-- packages/db/migrations/0005_leaderboard_lock.sql
-- Patch 1.0 -> 1.1: Pantau selalu berdukungan >= ambang, dan dukungan tidak bisa ditarik di Pantau.
begin;

-- 1. kolom + isi ulang data lama sebelum constraint dipasang
alter table disaster_events add column if not exists reached_leaderboard_at timestamptz;

update disaster_events e
   set reached_leaderboard_at = coalesce(
         (select min(a.approved_at) from pic_assignments a
           where a.event_id = e.id and a.status = 'approved'),
         now())
 where e.reached_leaderboard_at is null
   and e.merged_into_id is null
   and (e.approved_pic_count > 0
        or e.like_count >= fn_setting_int('trending_threshold_likes', 50));

-- `add constraint` tidak punya bentuk idempoten, jadi dijaga blok DO. Tanpa ini
-- `db:push` gagal pada jalankan kedua, dan migrasi ini memang dijalankan setiap
-- kali (lihat package.json).
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'pantau_requires_leaderboard'
       and conrelid = 'disaster_events'::regclass
  ) then
    alter table disaster_events
      add constraint pantau_requires_leaderboard
      check (approved_pic_count = 0 or reached_leaderboard_at is not null);
  end if;
end
$$;

-- 2. indeks
create index if not exists disaster_events_board_idx
  on disaster_events (like_count desc, last_activity_at desc)
  where merged_into_id is null and status <> 'archived';
create index if not exists disaster_events_cursor_idx
  on disaster_events (last_activity_at desc, id desc)
  where merged_into_id is null and status <> 'archived';

-- 3. fungsi
create or replace function fn_sync_like_count() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    -- reached_leaderboard_at diisi sekali saat ambang tercapai dan tidak pernah dikosongkan
    update disaster_events
       set like_count = like_count + 1,
           last_activity_at = now(),
           reached_leaderboard_at = coalesce(
             reached_leaderboard_at,
             case when like_count + 1 >= fn_setting_int('trending_threshold_likes', 50) then now() end)
     where id = new.event_id;
    return new;
  else
    update disaster_events
       set like_count = greatest(like_count - 1, 0)
     where id = old.event_id;
    return old;
  end if;
end;
$$;

-- dukungan tidak bisa ditarik setelah berita punya penanggung jawab (Pantau)
create or replace function fn_guard_like_delete() returns trigger
language plpgsql as $$
begin
  -- penghapusan berantai (hapus akun atau event) berjalan di dalam trigger RI, kedalaman > 1
  if pg_trigger_depth() > 1 then
    return old;
  end if;
  -- fn_merge_events memindahkan like dan menyalakan penanda ini selama transaksinya
  if current_setting('app.bypass_like_lock', true) = 'on' then
    return old;
  end if;
  if exists (select 1 from disaster_events where id = old.event_id and approved_pic_count > 0) then
    raise exception 'LIKES_LOCKED_IN_PANTAU' using errcode = '23514';
  end if;
  return old;
end;
$$;

-- sampul event diambil dari foto pertama yang masuk
create or replace function fn_set_event_cover() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update disaster_events e
     set cover_media_key = new.r2_key
    from posts p
   where p.id = new.post_id
     and e.id = p.event_id
     and e.cover_media_key is null
     and new.mime_type like 'image/%';
  return new;
end;
$$;

-- ambang diubah admin -> berita yang sudah melewati ambang baru ikut ditandai
create or replace function fn_refresh_leaderboard_flags() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update disaster_events
     set reached_leaderboard_at = now()
   where reached_leaderboard_at is null
     and merged_into_id is null
     and like_count >= (new.value #>> '{}')::integer;
  return new;
end;
$$;

-- hanya penyalur terverifikasi yang boleh mengajukan/disetujui; tidak boleh menyetujui diri sendiri.
-- Hanya berita yang pernah masuk Leaderboard yang bisa diajukan, dan hanya yang dukungannya
-- masih >= ambang yang bisa disetujui, sehingga Pantau selalu berisi berita berdukungan >= ambang.
create or replace function fn_guard_pic_assignment() returns trigger
language plpgsql as $$
declare
  v_verification verification_status;
  v_reached      timestamptz;
  v_likes        integer;
begin
  select verification_status into v_verification
    from distributor_profiles where profile_id = new.distributor_id;

  if v_verification is null then
    raise exception 'DISTRIBUTOR_PROFILE_MISSING' using errcode = '23514';
  end if;

  if new.status in ('applied','approved') and v_verification <> 'verified' then
    raise exception 'DISTRIBUTOR_NOT_VERIFIED' using errcode = '42501';
  end if;

  if new.status in ('applied','approved') then
    select reached_leaderboard_at, like_count into v_reached, v_likes
      from disaster_events where id = new.event_id;

    if v_reached is null then
      raise exception 'EVENT_NOT_ON_LEADERBOARD' using errcode = '23514';
    end if;

    if new.status = 'approved'
       and (tg_op = 'INSERT' or old.status is distinct from 'approved')
       and v_likes < fn_setting_int('trending_threshold_likes', 50) then
      raise exception 'EVENT_BELOW_LEADERBOARD_THRESHOLD' using errcode = '23514';
    end if;
  end if;

  if new.status = 'approved' then
    if new.reviewed_by = new.distributor_id then
      raise exception 'SELF_APPROVAL_FORBIDDEN' using errcode = '42501';
    end if;
    if new.approved_at is null then
      new.approved_at := now();
    end if;
    if new.reviewed_at is null then
      new.reviewed_at := now();
    end if;
  end if;

  return new;
end;
$$;

create or replace function fn_merge_events(
  p_source uuid,
  p_target uuid,
  p_similarity numeric default null,
  p_model text default null,
  p_actor uuid default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_source disaster_events;
  v_target disaster_events;
begin
  if p_source = p_target then
    raise exception 'MERGE_SELF' using errcode = '22023';
  end if;

  select * into v_source from disaster_events where id = p_source for update;
  select * into v_target from disaster_events where id = p_target for update;

  if v_source.id is null or v_target.id is null then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_source.merged_into_id is not null or v_target.merged_into_id is not null then
    raise exception 'EVENT_ALREADY_MERGED' using errcode = '22023';
  end if;

  -- like sumber dipindahkan dan dihapus; kunci like Pantau dilewati selama transaksi merge
  perform set_config('app.bypass_like_lock', 'on', true);

  -- target mewarisi penanda Leaderboard dan sampul sumber SEBELUM pengajuan dipindah,
  -- supaya constraint pantau_requires_leaderboard dan guard pengajuan tetap lolos
  update disaster_events
     set reached_leaderboard_at = least(reached_leaderboard_at, v_source.reached_leaderboard_at),
         cover_media_key        = coalesce(cover_media_key, v_source.cover_media_key)
   where id = p_target;

  update posts set event_id = p_target where event_id = p_source;
  update relief_posts set event_id = p_target where event_id = p_source;

  insert into event_likes (event_id, profile_id, created_at)
  select p_target, profile_id, created_at from event_likes where event_id = p_source
  on conflict (event_id, profile_id) do nothing;
  delete from event_likes where event_id = p_source;

  -- pengajuan dengan distributor yang sama digabung, rujukan uang dipindahkan dulu
  update donations d
     set pic_assignment_id = t.id, event_id = p_target
    from pic_assignments s
    join pic_assignments t
      on t.event_id = p_target and t.distributor_id = s.distributor_id
   where d.pic_assignment_id = s.id and s.event_id = p_source;

  update disbursements b
     set pic_assignment_id = t.id
    from pic_assignments s
    join pic_assignments t
      on t.event_id = p_target and t.distributor_id = s.distributor_id
   where b.pic_assignment_id = s.id and s.event_id = p_source;

  update ledger_entries l
     set pic_assignment_id = t.id
    from pic_assignments s
    join pic_assignments t
      on t.event_id = p_target and t.distributor_id = s.distributor_id
   where l.pic_assignment_id = s.id and s.event_id = p_source;

  delete from pic_assignments s
   where s.event_id = p_source
     and exists (
       select 1 from pic_assignments t
        where t.event_id = p_target and t.distributor_id = s.distributor_id
     );

  update pic_assignments set event_id = p_target where event_id = p_source;

  -- donasi yang rujukan penanggung jawabnya ikut pindah harus ikut pindah event
  update donations d
     set event_id = p_target
    from pic_assignments a
   where a.id = d.pic_assignment_id and a.event_id = p_target and d.event_id = p_source;

  update disaster_events e
     set post_count   = (select count(*) from posts p where p.event_id = e.id and p.status = 'published'),
         like_count   = (select count(*) from event_likes l where l.event_id = e.id),
         last_activity_at = now()
   where e.id in (p_source, p_target);

  update disaster_events
     set merged_into_id = p_target,
         status = 'archived',
         post_count = 0,
         like_count = 0,
         approved_pic_count = 0
   where id = p_source;

  insert into event_merges (source_event_id, target_event_id, similarity, model, decided_by, decided_by_profile)
  values (p_source, p_target, p_similarity, p_model,
          case when p_actor is null then 'ai' else 'admin' end, p_actor);

  insert into audit_logs (actor_id, action, entity, entity_id, payload)
  values (p_actor, 'event.merge', 'disaster_events', p_target,
          jsonb_build_object('source', p_source, 'similarity', p_similarity, 'model', p_model));

  perform set_config('app.bypass_like_lock', 'off', true);
end;
$$;

-- 4. trigger
drop trigger if exists trg_like_lock         on event_likes;
drop trigger if exists trg_event_cover       on post_media;
drop trigger if exists trg_threshold_changed on app_settings;

create trigger trg_like_lock
  before delete on event_likes
  for each row execute function fn_guard_like_delete();

create trigger trg_event_cover
  after insert on post_media
  for each row execute function fn_set_event_cover();

create trigger trg_threshold_changed
  after insert or update of value on app_settings
  for each row when (new.key = 'trending_threshold_likes')
  execute function fn_refresh_leaderboard_flags();

-- 5. view
-- `create or replace view` tidak bisa mengubah urutan kolom yang sudah ada, jadi
-- `cover_media_key` dipertahankan di posisi lamanya dan dua kolom baru
-- ditambahkan di ujung. Kalau urutannya digeser, migrasi gagal dengan
-- "cannot change name of view column".
-- feed: section dihitung, bukan disimpan
create or replace view v_event_feed as
select e.id,
       e.title,
       e.disaster_type,
       e.summary,
       e.status,
       st_y(e.location::geometry) as lat,
       st_x(e.location::geometry) as lng,
       e.village,
       e.district,
       e.regency,
       e.province,
       e.radius_m,
       e.severity,
       e.like_count,
       e.post_count,
       e.approved_pic_count,
       e.cover_media_key,
       e.first_reported_at,
       e.last_activity_at,
       case
         when e.approved_pic_count > 0 then 'pantau'
         when e.like_count >= fn_setting_int('trending_threshold_likes', 50) then 'leaderboard'
         else 'terbaru'
       end as section,
       coalesce((
         select jsonb_agg(jsonb_build_object(
                  'id', u.author_id,
                  'name', u.display_name,
                  'username', u.username,
                  'post_count', u.post_count
                ) order by u.first_post_at)
           from v_event_uploaders u
          where u.event_id = e.id
       ), '[]'::jsonb) as uploaders,
       (select count(*) from relief_posts r where r.event_id = e.id and r.status = 'active') as posko_count,
       e.reached_leaderboard_at,
       (e.approved_pic_count > 0) as likes_locked
  from disaster_events e
 where e.merged_into_id is null
   and e.status <> 'archived';

-- View baru tidak ikut grant `on all tables` yang dijalankan migrasi 0002
-- (objeknya belum ada saat itu), dan `alter default privileges` tidak menjamin
-- berlaku untuk view. Tanpa baris ini, PostgREST menolak dengan 42501 sebelum
-- RLS sempat menilai policy.
grant select on v_event_feed, v_leaderboard, v_event_pantau
  to anon, authenticated, service_role;

-- Leaderboard: peringkat berdasarkan dukungan, seri diurut aktivitas terbaru (PRD LIKE-02)
create or replace view v_leaderboard as
select (row_number() over (order by f.like_count desc, f.last_activity_at desc, f.id))::int as rank,
       f.id, f.title, f.disaster_type, f.village, f.district, f.regency, f.province,
       f.like_count, f.post_count, f.posko_count, f.cover_media_key,
       f.first_reported_at, f.last_activity_at, f.uploaders
  from v_event_feed f
 where f.section = 'leaderboard';

-- kartu Pantau: dukungan tetap tampil, ditambah dana dan progres kebutuhan
create or replace view v_event_pantau as
select f.id, f.title, f.disaster_type, f.village, f.district, f.regency, f.province,
       f.like_count, f.post_count, f.posko_count, f.approved_pic_count, f.cover_media_key,
       f.reached_leaderboard_at, f.first_reported_at, f.last_activity_at, f.uploaders,
       coalesce(m.total_donated, 0)       as total_donated,
       coalesce(m.donor_count, 0)         as donor_count,
       coalesce(n.needs_fulfilled_pct, 0) as needs_fulfilled_pct
  from v_event_feed f
  left join lateral (
    select sum(d.amount) as total_donated,
           (count(distinct coalesce(d.donor_id::text, d.guest_email, d.id::text)))::int as donor_count
      from donations d
      join pic_assignments a on a.id = d.pic_assignment_id
     where a.event_id = f.id and d.status = 'paid'
  ) m on true
  left join lateral (
    select (round(100 * avg(least(x.quantity_fulfilled / x.quantity_needed, 1))))::int as needs_fulfilled_pct
      from posko_needs x
      join v_posko_public p on p.id = x.posko_id
     where p.event_id = f.id and x.status <> 'cancelled'
  ) n on true
 where f.section = 'pantau';

commit;

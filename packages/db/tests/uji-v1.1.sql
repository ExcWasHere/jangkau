-- Uji penerimaan skema v1.1 — dijalankan di dalam transaksi yang di-rollback.
--
-- Berkas ini berasal dari `uji-v1.1.sql` (dokumen skema §13.2) dengan satu
-- penyesuaian: `loc` bertipe `geography`, bukan `point`. Dokumen menguji DDL
-- dengan shim PostGIS, sedangkan database sungguhan memakai PostGIS asli yang
-- menolak `point` pada kolom `geography`.
--
-- Jalankan: bun run db:test
\set ON_ERROR_STOP on
drop schema if exists t cascade; create schema t;
create table t.results(n serial, name text, ok boolean, detail text);
create function t.ok(p_name text, p_cond boolean, p_detail text default null) returns void language sql as
$$ insert into t.results(name,ok,detail) values (p_name, coalesce(p_cond,false), p_detail) $$;
-- Isolasi dari data demo. Uji ini memakai peringkat absolut (#1, #2), jadi
-- berita yang sudah ada diarsipkan dulu — di dalam transaksi yang sama, sehingga
-- pembatalan di akhir ikut mengembalikannya.
update disaster_events set status = 'archived';

create function t.expect_err(p_name text, p_sql text, p_msg text) returns void language plpgsql as $$
begin
  begin
    execute p_sql; perform t.ok(p_name,false,'tidak ada galat');
  exception when others then
    perform t.ok(p_name, sqlerrm like '%'||p_msg||'%', sqlerrm);
  end;
end $$;

do $$
declare
  u uuid[]; adm uuid := gen_random_uuid(); d1 uuid := gen_random_uuid(); d2 uuid := gen_random_uuid();
  e1 uuid; e2 uuid; e3 uuid; e4 uuid; e5 uuid; e6 uuid; e7 uuid; e8 uuid; e9 uuid; x uuid := gen_random_uuid(); s uuid; tg uuid;
  pic uuid; pic2 uuid; i int; r record; v_n int; p1 uuid; loc geography := st_setsrid(st_makepoint(112.6,-7.9),4326)::geography;
  v_cover text;
begin
  for i in 1..60 loop
    u[i] := gen_random_uuid();
    insert into auth.users(id,email) values (u[i], 'u'||i||'@uji.id');
  end loop;
  insert into auth.users(id,email) values (adm,'admin@uji.id'),(d1,'d1@uji.id'),(d2,'d2@uji.id'),(x,'xx@uji.id');
  update profiles set account_type='distributor' where id in (d1,d2);
  insert into distributor_profiles(profile_id,label,display_name,verification_status,verified_at)
    values (d1,'organization','Yayasan Uji','verified',now()),(d2,'volunteer','Relawan Uji','verified',now());

  -- ===== E1: naik ke Leaderboard lalu Pantau =====
  insert into disaster_events(title,location) values ('Banjir Uji Satu',loc) returning id into e1;
  for i in 1..49 loop insert into event_likes(event_id,profile_id) values (e1,u[i]); end loop;
  select * into r from v_event_feed where id=e1;
  perform t.ok('N1 49 like: terbaru, belum ditandai', r.like_count=49 and r.section='terbaru' and r.reached_leaderboard_at is null);

  insert into event_likes(event_id,profile_id) values (e1,u[50]);
  select * into r from v_event_feed where id=e1;
  perform t.ok('N2 like ke-50: leaderboard + penanda terisi', r.like_count=50 and r.section='leaderboard' and r.reached_leaderboard_at is not null);
  perform t.ok('N2b v_leaderboard memuat E1 peringkat 1', (select rank from v_leaderboard where id=e1)=1);

  delete from event_likes where event_id=e1 and profile_id=u[50];
  select * into r from v_event_feed where id=e1;
  perform t.ok('N3 unlike di Leaderboard: kembali terbaru, penanda tetap', r.like_count=49 and r.section='terbaru' and r.reached_leaderboard_at is not null);

  -- ===== pengajuan penanggung jawab =====
  insert into disaster_events(title,location) values ('Longsor Uji Dua',loc) returning id into e2;
  for i in 1..5 loop insert into event_likes(event_id,profile_id) values (e2,u[i]); end loop;
  perform t.expect_err('N4 ajukan ke berita yang belum pernah di Leaderboard',
    format($f$insert into pic_assignments(event_id,distributor_id,pitch) values (%L,%L,%L)$f$, e2,d1,repeat('x',60)),
    'EVENT_NOT_ON_LEADERBOARD');

  insert into pic_assignments(event_id,distributor_id,pitch) values (e1,d1,repeat('y',60)) returning id into pic;
  perform t.ok('N5 ajukan ke berita yang pernah di Leaderboard (49 like sekarang): diterima', (select status from pic_assignments where id=pic)='applied');

  perform t.expect_err('N6 setujui saat dukungan 49 < 50',
    format($f$update pic_assignments set status='approved', reviewed_by=%L, reviewed_at=now() where id=%L$f$, adm, pic),
    'EVENT_BELOW_LEADERBOARD_THRESHOLD');

  insert into event_likes(event_id,profile_id) values (e1,u[50]);
  update pic_assignments set status='approved', reviewed_by=adm, reviewed_at=now() where id=pic;
  select * into r from v_event_feed where id=e1;
  perform t.ok('N7 setujui di 50 like: section pantau, likes_locked', r.section='pantau' and r.like_count=50 and r.likes_locked and r.approved_pic_count=1);
  perform t.ok('N7b v_event_pantau memuat E1 dengan like 50', (select like_count from v_event_pantau where id=e1)=50);

  perform t.expect_err('N8 tarik like di Pantau ditolak',
    format($f$delete from event_likes where event_id=%L and profile_id=%L$f$, e1,u[50]), 'LIKES_LOCKED_IN_PANTAU');
  perform t.ok('N8b like_count tetap 50 setelah penolakan', (select like_count from disaster_events where id=e1)=50);
  insert into event_likes(event_id,profile_id) values (e1,x);
  perform t.ok('N8c like baru di Pantau tetap boleh (51)', (select like_count from disaster_events where id=e1)=51);

  insert into disaster_events(title,location) values ('Event Uji Tiga',loc) returning id into e3;
  perform t.expect_err('N9 CHECK: approved_pic_count>0 tanpa penanda ditolak',
    format($f$update disaster_events set approved_pic_count=1 where id=%L$f$, e3), 'pantau_requires_leaderboard');

  delete from profiles where id=x;
  perform t.ok('N10 hapus akun (cascade) lolos kunci like; count turun ke 50', (select like_count from disaster_events where id=e1)=50);

  update pic_assignments set status='revoked', revoked_at=now(), reviewed_at=now() where id=pic;
  select * into r from v_event_feed where id=e1;
  perform t.ok('N11 PIC dicabut: kembali leaderboard (50 like)', r.section='leaderboard' and r.approved_pic_count=0 and not r.likes_locked);
  delete from event_likes where event_id=e1 and profile_id=u[50];
  perform t.ok('N11b unlike boleh lagi setelah PIC dicabut', (select like_count from disaster_events where id=e1)=49);

  -- ===== ambang diubah =====
  insert into disaster_events(title,location) values ('Event Uji Empat',loc) returning id into e4;
  for i in 1..35 loop insert into event_likes(event_id,profile_id) values (e4,u[i]); end loop;
  insert into disaster_events(title,location) values ('Event Uji Lima',loc) returning id into e5;
  for i in 1..20 loop insert into event_likes(event_id,profile_id) values (e5,u[i]); end loop;
  perform t.ok('N12 sebelum ambang turun: E4 belum ditandai', (select reached_leaderboard_at from disaster_events where id=e4) is null);
  update app_settings set value='30'::jsonb where key='trending_threshold_likes';
  perform t.ok('N12b ambang 30: E4 (35) ditandai, E5 (20) tidak',
    (select reached_leaderboard_at from disaster_events where id=e4) is not null
    and (select reached_leaderboard_at from disaster_events where id=e5) is null);
  update app_settings set value='50'::jsonb where key='trending_threshold_likes';
  perform t.ok('N12c ambang kembali 50: E4 tetap ditandai (sticky)', (select reached_leaderboard_at from disaster_events where id=e4) is not null);

  -- ===== merge =====
  insert into disaster_events(title,location) values ('Sumber Merge',loc) returning id into s;
  for i in 1..55 loop insert into event_likes(event_id,profile_id) values (s,u[i]); end loop;
  insert into pic_assignments(event_id,distributor_id,pitch) values (s,d2,repeat('z',60)) returning id into pic2;
  update pic_assignments set status='approved', reviewed_by=adm, reviewed_at=now() where id=pic2;
  insert into donations(pic_assignment_id,event_id,amount,midtrans_order_id,claim_token,status,guest_email)
    values (pic2,s,5000,'ORD-UJI-1','tok-uji-1','paid','g@uji.id');
  insert into disaster_events(title,location) values ('Target Merge',loc) returning id into tg;
  for i in 41..50 loop insert into event_likes(event_id,profile_id) values (tg,u[i]); end loop;

  perform fn_merge_events(s, tg, 0.9, 'uji', null);
  select * into r from v_event_feed where id=tg;
  perform t.ok('M1 target mewarisi penanda + PIC, section pantau', r.section='pantau' and r.reached_leaderboard_at is not null and r.approved_pic_count=1);
  perform t.ok('M2 like gabungan dideduplikasi (55) dan like sumber terhapus', r.like_count=55 and (select count(*) from event_likes where event_id=s)=0);
  perform t.ok('M3 sumber diarsipkan, like 0', (select status::text||like_count from disaster_events where id=s)='archived0');
  perform t.ok('M4 donasi ikut pindah event', (select event_id from donations where midtrans_order_id='ORD-UJI-1')=tg);
  perform t.ok('M5 v_event_pantau menghitung dana setelah merge', (select total_donated from v_event_pantau where id=tg)=5000 and (select donor_count from v_event_pantau where id=tg)=1);
  perform t.expect_err('M6 penanda bypass sudah dilepas: unlike di target ditolak',
    format($f$delete from event_likes where event_id=%L and profile_id=%L$f$, tg,u[1]), 'LIKES_LOCKED_IN_PANTAU');
  perform t.expect_err('M7 merge ulang ditolak', format($f$select fn_merge_events(%L,%L)$f$, s, tg), 'EVENT_ALREADY_MERGED');

  -- ===== sampul =====
  insert into disaster_events(title,location) values ('Event Uji Enam',loc) returning id into e6;
  insert into posts(client_uuid,event_id,author_id,body,location,captured_at)
    values (gen_random_uuid(),e6,u[1],'Air naik setinggi paha orang dewasa di jalan utama.',loc,now()) returning id into p1;
  insert into post_media(post_id,r2_key,mime_type,size_bytes) values (p1,'k/dokumen.pdf','application/pdf',1000);
  perform t.ok('C1 berkas non-gambar tidak jadi sampul', (select cover_media_key from disaster_events where id=e6) is null);
  insert into post_media(post_id,r2_key,mime_type,size_bytes) values (p1,'k/foto1.jpg','image/jpeg',1000);
  insert into post_media(post_id,r2_key,mime_type,size_bytes) values (p1,'k/foto2.jpg','image/jpeg',1000);
  perform t.ok('C2 foto pertama jadi sampul, foto kedua tidak menimpa', (select cover_media_key from disaster_events where id=e6)='k/foto1.jpg');
  perform t.ok('C3 v_event_feed memuat cover_media_key', (select cover_media_key from v_event_feed where id=e6)='k/foto1.jpg');

  -- ===== regresi like + urutan leaderboard =====
  insert into disaster_events(title,location) values ('Event Uji Tujuh',loc) returning id into e7;
  for i in 1..3 loop insert into event_likes(event_id,profile_id) values (e7,u[i]); end loop;
  delete from event_likes where event_id=e7 and profile_id=u[1];
  perform t.ok('R1 like/unlike: count sama dengan jumlah baris', (select like_count from disaster_events where id=e7)=(select count(*) from event_likes where event_id=e7) and (select like_count from disaster_events where id=e7)=2);

  insert into disaster_events(title,location) values ('Papan Delapan',loc) returning id into e8;
  for i in 1..60 loop insert into event_likes(event_id,profile_id) values (e8,u[i]); end loop;
  insert into disaster_events(title,location) values ('Papan Sembilan',loc) returning id into e9;
  for i in 1..52 loop insert into event_likes(event_id,profile_id) values (e9,u[i]); end loop;
  perform t.ok('L1 urutan v_leaderboard menurut like (60 lalu 52)', (select rank from v_leaderboard where id=e8)=1 and (select rank from v_leaderboard where id=e9)=2);
  perform t.ok('L2 Pantau tidak pernah di bawah ambang di data uji',
    not exists (select 1 from v_event_pantau where like_count < 50));
end $$;
select n, case when ok then 'LULUS' else 'GAGAL' end as hasil, name, case when ok then '' else detail end as detail from t.results order by n;
select count(*) filter (where ok) as lulus, count(*) filter (where not ok) as gagal from t.results;

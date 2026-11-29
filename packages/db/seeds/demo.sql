-- Jangkau — data demo untuk Final Day (skema v1.1).
--
-- Sifat seed ini: **reset**, bukan tambahan. Ia mengosongkan seluruh tabel
-- domain lalu membangun ulang dari nol. Alasannya bukan kemalasan: Leaderboard
-- dan Pantau hanya benar kalau jumlah dukungan tepat (112, 87, 96, …), dan
-- angka itu tidak mungkin dijamin oleh seed yang menumpuk di atas data lama.
-- Profil, akun auth, dan `app_settings` tidak disentuh.
--
-- Idempoten: jalankan berapa kali pun, hasilnya sama.
--
-- Akun demo (password semua: Jangkau2026!)
--   demo.admin@jangkau.test      admin
--   demo.pelapor@jangkau.test    warga, punya lencana Pelapor
--   demo.org@jangkau.test        penyalur organisasi, terverifikasi
--   demo.relawan@jangkau.test    penyalur relawan, terverifikasi
--   demo.kreator@jangkau.test    penyalur kreator, terverifikasi
--   demo.penyalurbaru@jangkau.test  penyalur terverifikasi, belum mengajukan PIC
--   demo.yayasanbaru@jangkau.test   penyalur menunggu verifikasi (antrean admin)
--   demo.warga1..5@jangkau.test  warga
--
-- Foto: Wikimedia Commons / Pexels, lisensi bebas. Kredit di README.

begin;

-- ============================================================ 0. reset data domain
--
-- `truncate ... cascade` dipilih daripada rangkaian `delete` karena:
--   - tidak menjalankan trigger per baris, sehingga kunci like di Pantau
--     (`fn_guard_like_delete`) tidak menolak pembersihan,
--   - urutan foreign key tidak perlu dipikirkan,
--   - `profiles` dan `auth.users` tidak ikut terhapus karena keduanya hanya
--     *dirujuk* tabel-tabel ini, bukan sebaliknya.
truncate table
  audit_logs,
  notifications,
  content_reports,
  expense_confirmations,
  expenses,
  ledger_entries,
  disbursements,
  donations,
  stock_logs,
  posko_stock,
  posko_needs,
  relief_posts,
  pic_assignments,
  event_merges,
  event_likes,
  post_media,
  posts,
  disaster_events,
  profile_badges,
  verification_documents
restart identity cascade;

-- Akun pengisi dukungan dari seed lama (warga1..75) dibuang supaya tidak ada
-- dua himpunan pemberi like yang tumpang tindih.
delete from auth.users where email ~ '^warga[0-9]+@jangkau\.test$';

-- ============================================================ 1. profil & akun
--
-- 120 pemberi dukungan sintetis. Satu profil hanya bisa memberi satu dukungan
-- per berita, jadi event dengan 112 dukungan butuh ≥ 112 profil. UUID dibuat
-- deterministik dari nama supaya id stabil antar-jalankan.
--
-- Kolom token WAJIB string kosong, bukan NULL: GoTrue membacanya saat login dan
-- NULL membuat setiap percobaan masuk gagal dengan "Database error querying
-- schema", bukan pesan kredensial salah.
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, role,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select md5('warga-' || g)::uuid,
       '00000000-0000-0000-0000-000000000000',
       'warga-' || lpad(g::text, 3, '0') || '@jangkau.test',
       crypt('Jangkau2026!', gen_salt('bf')),
       now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('full_name', 'Warga ' || lpad(g::text, 3, '0')),
       now(), now(), 'authenticated', 'authenticated',
       '', '', '', ''
  from generate_series(1, 120) g
on conflict (id) do nothing;

-- Nama tampil dari trigger memakai bagian email sebelum `@` ("warga-001").
-- Dirapikan supaya terbaca manusia di daftar pengunggah.
update profiles p
   set display_name = 'Warga ' || lpad((regexp_replace(u.email, '^warga-0*([0-9]+)@.*$', '\1'))::int::text, 3, '0')
  from auth.users u
 where u.id = p.id
   and u.email ~ '^warga-[0-9]+@jangkau\.test$';

-- Peran khusus.
update profiles set is_admin = true where id = '5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4';

-- Akun demo yang dibuat sebelum skema baru belum punya account_type di metadata
-- auth, jadi diselaraskan di sini supaya UI menampilkan tipe akun yang benar.
update profiles
   set account_type = 'distributor'
 where id in ('a9fa8043-2f56-41da-9e3c-c38d29a6b29d',
              '5165d200-f27e-49c6-b740-23c7add9c7ba',
              '2f0da1a0-677b-42d7-a77b-baf8a9d56a6e',
              '4f0da1a0-677b-42d7-a77b-baf8a9d56a6e',
              '3f0da1a0-677b-42d7-a77b-baf8a9d56a6e');

-- Tiga penyalur terverifikasi (organisasi, relawan, kreator) + satu yang masih
-- menunggu verifikasi supaya antrean admin berisi pekerjaan nyata.
insert into distributor_profiles (
  profile_id, label, display_name, bio, home_city, contact_email, contact_phone,
  social_url, follower_count, verification_status, verified_at, verified_by
) values
  ('a9fa8043-2f56-41da-9e3c-c38d29a6b29d','organization','Yayasan Siaga Nusantara',
   'Yayasan kemanusiaan yang bergerak di respons bencana sejak 2014. Fokus pada logistik pangan dan air bersih.',
   'Malang','halo@siaganusantara.test','0341000001','https://instagram.com/siaganusantara', 18400,
   'verified', now() - interval '9 days', '5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4'),

  ('5165d200-f27e-49c6-b740-23c7add9c7ba','volunteer','Budi Santoso',
   'Relawan lapangan, enam tahun terlibat di posko pengungsian Jawa Timur.',
   'Malang','budi@jangkau.test','081200000002', null, null,
   'verified', now() - interval '9 days', '5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4'),

  ('2f0da1a0-677b-42d7-a77b-baf8a9d56a6e','creator','Rangga Prasetya',
   'Kreator konten kemanusiaan. Meliput langsung dari lokasi bencana.',
   'Bandung','rangga@jangkau.test','081200000003','https://instagram.com/ranggaprasetya', 96000,
   'verified', now() - interval '8 days', '5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4'),

  ('4f0da1a0-677b-42d7-a77b-baf8a9d56a6e','volunteer','Sari Wulandari',
   'Relawan pengurus posko di Malang, aktif sejak 2025.',
   'Malang','sari@jangkau.test','081200000004', null, null,
   'verified', now() - interval '7 days', '5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4'),

  ('3f0da1a0-677b-42d7-a77b-baf8a9d56a6e','organization','Yayasan Bina Desa',
   'Yayasan yang bergerak di pemberdayaan desa. Mengajukan verifikasi untuk respons bencana.',
   'Yogyakarta','halo@binadesa.test','081200000005','https://instagram.com/binadesa', 5200,
   'pending', null, null)
on conflict (profile_id) do update set
  label               = excluded.label,
  display_name        = excluded.display_name,
  bio                 = excluded.bio,
  home_city           = excluded.home_city,
  contact_email       = excluded.contact_email,
  contact_phone       = excluded.contact_phone,
  social_url          = excluded.social_url,
  follower_count      = excluded.follower_count,
  verification_status = excluded.verification_status,
  verified_at         = excluded.verified_at,
  verified_by         = excluded.verified_by;

-- Dokumen verifikasi untuk pengajuan yang menunggu, supaya admin punya bahan
-- untuk disetujui/ditolak. Ketiga dokumen wajib harus disetujui sebelum
-- verifikasi bisa lolos.
insert into verification_documents (id, profile_id, kind, r2_key, mime_type, size_bytes, note)
values
  ('0d000000-0000-4000-8000-000000000001','3f0da1a0-677b-42d7-a77b-baf8a9d56a6e','legal_deed',
   'verification/demo/binadesa-akta.pdf','application/pdf',184320,'Akta pendirian yayasan'),
  ('0d000000-0000-4000-8000-000000000002','3f0da1a0-677b-42d7-a77b-baf8a9d56a6e','sk_kemenkumham',
   'verification/demo/binadesa-sk.pdf','application/pdf',214016,'SK Kemenkumham 2021'),
  ('0d000000-0000-4000-8000-000000000003','3f0da1a0-677b-42d7-a77b-baf8a9d56a6e','pic_identity',
   'verification/demo/binadesa-ktp.webp','image/webp',92160,'KTP penanggung jawab')
on conflict (r2_key) do nothing;

-- ============================================================ 2. berita (event)
--
-- 23 event: 5 Leaderboard, 4 Pantau, 14 Terbaru (database-schema.md §11).
-- `cover_media_key` diisi langsung karena hanya lima foto demo tersedia;
-- `post_media.r2_key` unik global sehingga satu berkas tidak bisa dipakai dua
-- post, tetapi boleh dipakai sebagai sampul beberapa event.
insert into disaster_events (
  id, title, disaster_type, summary, location, radius_m,
  village, district, regency, province, severity, status, cover_media_key,
  first_reported_at, last_activity_at, created_by
) values
  -- ---------------------------------------------------------- Leaderboard
  ('e0000000-0000-4000-8000-000000000001','Banjir Bandang Gunung Arjuna','flash_flood',
   'Air bah dari lereng Arjuna menerjang tiga dusun dalam satu malam. Warga mengungsi ke balai desa dan masjid.',
   st_setsrid(st_makepoint(112.6005,-7.9005),4326)::geography, 1500,
   'Sumberpucung','Kromengan','Malang','Jawa Timur',4,'open',
   'posts/2026/11/jakarta-flood-2020.webp',
   now() - interval '3 days', now() - interval '2 days 6 hours','1c414d44-911d-4860-a56f-db8e5c43fa2e'),

  ('e0000000-0000-4000-8000-000000000002','Kebakaran Pasar Cipulir','fire',
   'Api membakar blok kios tekstil dan merambat ke los tengah. Pedagang kehilangan dagangan dan tempat usaha.',
   st_setsrid(st_makepoint(106.7650,-6.2350),4326)::geography, 1200,
   'Cipulir','Kebayoran Lama','Jakarta Selatan','DKI Jakarta',4,'open',
   'posts/2026/11/tangerang-prison-fire.webp',
   now() - interval '4 days', now() - interval '2 days 20 hours','18f473eb-851c-4c51-917f-f3bda576c9b2'),

  ('e0000000-0000-4000-8000-000000000003','Gempa Cianjur','earthquake',
   'Guncangan merusak ratusan rumah dan menutup akses jalan desa. Warga bertahan di halaman karena takut gempa susulan.',
   st_setsrid(st_makepoint(107.1400,-6.8200),4326)::geography, 3000,
   'Cugenang','Cugenang','Cianjur','Jawa Barat',5,'open',
   'posts/2026/11/sumbar-flood.webp',
   now() - interval '5 days', now() - interval '3 days 4 hours','13879bda-33cd-4e3c-b242-75f9e16d90e2'),

  ('e0000000-0000-4000-8000-000000000004','Longsor Cisarua','landslide',
   'Tebing setinggi enam meter longsor menimpa rumah dan menutup jalur Puncak. Dua dusun terisolasi.',
   st_setsrid(st_makepoint(106.9400,-6.6900),4326)::geography, 2000,
   'Cisarua','Cisarua','Bogor','Jawa Barat',4,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '6 days', now() - interval '3 days 18 hours','b05ed853-3953-43cf-a671-a8997fe1361f'),

  ('e0000000-0000-4000-8000-000000000005','Banjir Tanjung Duren','flood',
   'Banjir setinggi dada orang dewasa merendam permukiman padat. Warga mengungsi ke musala dan rumah kerabat.',
   st_setsrid(st_makepoint(106.7930,-6.1680),4326)::geography, 2500,
   'Tanjung Duren','Grogol Petamburan','Jakarta Barat','DKI Jakarta',3,'open',
   'posts/2026/11/jakarta-flood-tanjung-duren.webp',
   now() - interval '7 days', now() - interval '4 days 2 hours','d44d757e-affa-477e-a72a-ef5e47336e04'),

  -- ---------------------------------------------------------- Pantau
  ('e0000000-0000-4000-8000-000000000006','Kebakaran Lapas Tangerang','fire',
   'Api melalap blok hunian dan menewaskan puluhan orang. Keluarga korban berkumpul di depan gerbang mencari informasi.',
   st_setsrid(st_makepoint(106.6319,-6.1783),4326)::geography, 1200,
   'Cipondoh','Cipondoh','Tangerang','Banten',5,'monitoring',
   'posts/2026/11/tangerang-prison-fire.webp',
   now() - interval '9 days', now() - interval '5 hours','1c414d44-911d-4860-a56f-db8e5c43fa2e'),

  ('e0000000-0000-4000-8000-000000000007','Erupsi Gunung Semeru','volcanic_eruption',
   'Guguran awan panas dan hujan abu melanda desa di lereng tenggara. Warga mengungsi ke barak pengungsian.',
   st_setsrid(st_makepoint(112.9220,-8.1080),4326)::geography, 3000,
   'Supiturang','Pronojiwo','Lumajang','Jawa Timur',3,'monitoring',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '8 days', now() - interval '8 hours','f9315f1c-0a82-4878-afb6-fdd42beac9af'),

  ('e0000000-0000-4000-8000-000000000008','Banjir Sumatera Barat','flood',
   'Banjir bandang merendam permukiman dan memutus jalan kabupaten. Warga mengungsi ke bangunan lebih tinggi.',
   st_setsrid(st_makepoint(100.2800,-0.4600),4326)::geography, 2000,
   'Lubuk Alung','Lubuk Alung','Padang Pariaman','Sumatera Barat',4,'monitoring',
   'posts/2026/11/sumbar-flood.webp',
   now() - interval '7 days', now() - interval '11 hours','d44d757e-affa-477e-a72a-ef5e47336e04'),

  ('e0000000-0000-4000-8000-000000000009','Angin Puting Beliung Sukabumi','storm',
   'Angin kencang merobohkan atap sekolah dan puluhan rumah. Warga bergotong royong membersihkan puing.',
   st_setsrid(st_makepoint(106.9200,-6.9200),4326)::geography, 1500,
   'Cisaat','Cisaat','Sukabumi','Jawa Barat',3,'monitoring',
   'posts/2026/11/jakarta-flood-2020.webp',
   now() - interval '6 days', now() - interval '14 hours','b05ed853-3953-43cf-a671-a8997fe1361f'),

  -- ---------------------------------------------------------- Terbaru
  ('e0000000-0000-4000-8000-000000000010','Longsor Cianjur Selatan','landslide',
   'Jalur penghubung antar-kecamatan tertimbun material longsor sejak dini hari. Belum ada akses alternatif.',
   st_setsrid(st_makepoint(107.0500,-7.2500),4326)::geography, 1500,
   'Sindangbarang','Sindangbarang','Cianjur','Jawa Barat',3,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '40 hours', now() - interval '36 minutes','13879bda-33cd-4e3c-b242-75f9e16d90e2'),

  ('e0000000-0000-4000-8000-000000000011','Banjir Aceh Barat','flood',
   'Sungai meluap setelah hujan tiga hari. Ratusan rumah terendam dan warga menampung air bersih.',
   st_setsrid(st_makepoint(96.1000,4.4000),4326)::geography, 2000,
   'Johan Pahlawan','Johan Pahlawan','Aceh Barat','Aceh',3,'open',
   'posts/2026/11/sumbar-flood.webp',
   now() - interval '38 hours', now() - interval '1 hour 12 minutes','f9315f1c-0a82-4878-afb6-fdd42beac9af'),

  ('e0000000-0000-4000-8000-000000000012','Kebakaran Hutan Riau','fire',
   'Titik panas meluas dan asap menutup jarak pandang. Sekolah diliburkan, warga butuh masker.',
   st_setsrid(st_makepoint(102.0000,0.8000),4326)::geography, 5000,
   'Minas','Minas','Siak','Riau',3,'open',
   'posts/2026/11/tangerang-prison-fire.webp',
   now() - interval '36 hours', now() - interval '1 hour 48 minutes','d44d757e-affa-477e-a72a-ef5e47336e04'),

  ('e0000000-0000-4000-8000-000000000013','Gempa Lombok Utara','earthquake',
   'Getaran meretakkan dinding rumah dan merobohkan satu masjid. Warga memilih tidur di luar rumah.',
   st_setsrid(st_makepoint(116.3000,-8.3500),4326)::geography, 2500,
   'Tanjung','Tanjung','Lombok Utara','Nusa Tenggara Barat',4,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '34 hours', now() - interval '2 hours 24 minutes','b05ed853-3953-43cf-a671-a8997fe1361f'),

  ('e0000000-0000-4000-8000-000000000014','Banjir Bandang Sigi','flash_flood',
   'Banjir membawa material kayu menutup jembatan desa. Dua dusun terputus dari pusat kecamatan.',
   st_setsrid(st_makepoint(119.9500,-1.1000),4326)::geography, 2000,
   'Kulawi','Kulawi','Sigi','Sulawesi Tengah',4,'open',
   'posts/2026/11/jakarta-flood-2020.webp',
   now() - interval '32 hours', now() - interval '3 hours 5 minutes','18f473eb-851c-4c51-917f-f3bda576c9b2'),

  ('e0000000-0000-4000-8000-000000000015','Erupsi Gunung Merapi','volcanic_eruption',
   'Hujan abu tipis menyelimuti lereng selatan. Warga menutup sumur dan memakai masker saat keluar.',
   st_setsrid(st_makepoint(110.4460,-7.5400),4326)::geography, 3000,
   'Cangkringan','Cangkringan','Sleman','DI Yogyakarta',3,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '30 hours', now() - interval '3 hours 40 minutes','13879bda-33cd-4e3c-b242-75f9e16d90e2'),

  ('e0000000-0000-4000-8000-000000000016','Kekeringan Sumba Timur','drought',
   'Sumber air mengering sejak awal bulan. Warga menempuh enam kilometer untuk mengambil air bersih.',
   st_setsrid(st_makepoint(120.2500,-9.6500),4326)::geography, 5000,
   'Pandawai','Pandawai','Sumba Timur','Nusa Tenggara Timur',3,'open',
   'posts/2026/11/sumbar-flood.webp',
   now() - interval '28 hours', now() - interval '4 hours 15 minutes','b05ed853-3953-43cf-a671-a8997fe1361f'),

  ('e0000000-0000-4000-8000-000000000017','Banjir Rob Demak','flood',
   'Air laut masuk ke permukiman pesisir dan menggenangi sawah. Warga mengungsi ke tempat lebih tinggi.',
   st_setsrid(st_makepoint(110.6400,-6.8900),4326)::geography, 2000,
   'Sayung','Sayung','Demak','Jawa Tengah',3,'open',
   'posts/2026/11/jakarta-flood-tanjung-duren.webp',
   now() - interval '26 hours', now() - interval '5 hours 2 minutes','f9315f1c-0a82-4878-afb6-fdd42beac9af'),

  ('e0000000-0000-4000-8000-000000000018','Puting Beliung Jeneponto','storm',
   'Angin merobohkan puluhan atap rumah dan menumbangkan pohon di jalan utama. Warga butuh terpal.',
   st_setsrid(st_makepoint(119.6800,-5.6800),4326)::geography, 1500,
   'Bangkala','Bangkala','Jeneponto','Sulawesi Selatan',3,'open',
   'posts/2026/11/jakarta-flood-2020.webp',
   now() - interval '24 hours', now() - interval '6 hours 30 minutes','d44d757e-affa-477e-a72a-ef5e47336e04'),

  ('e0000000-0000-4000-8000-000000000019','Longsor Toraja','landslide',
   'Material longsor menutup badan jalan dan menimpa dua rumah. Warga mengungsi ke rumah kerabat.',
   st_setsrid(st_makepoint(119.8200,-3.0700),4326)::geography, 2000,
   'Rantepao','Rantepao','Tana Toraja','Sulawesi Selatan',4,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '22 hours', now() - interval '7 hours 12 minutes','18f473eb-851c-4c51-917f-f3bda576c9b2'),

  ('e0000000-0000-4000-8000-000000000020','Banjir Manado','flood',
   'Hujan deras membuat drainase meluap dan merendam jalan protokol. Kendaraan tidak bisa lewat.',
   st_setsrid(st_makepoint(124.8400,1.4700),4326)::geography, 2000,
   'Wenang','Wenang','Manado','Sulawesi Utara',3,'open',
   'posts/2026/11/jakarta-flood-tanjung-duren.webp',
   now() - interval '20 hours', now() - interval '8 hours 45 minutes','13879bda-33cd-4e3c-b242-75f9e16d90e2'),

  ('e0000000-0000-4000-8000-000000000021','Gempa Bantul','earthquake',
   'Getaran meretakkan dinding sekolah dan balai desa. Warga memeriksa bangunan sebelum masuk kembali.',
   st_setsrid(st_makepoint(110.3300,-7.8900),4326)::geography, 1500,
   'Imogiri','Imogiri','Bantul','DI Yogyakarta',3,'open',
   'posts/2026/11/semeru-eruption.webp',
   now() - interval '18 hours', now() - interval '10 hours 20 minutes','b05ed853-3953-43cf-a671-a8997fe1361f'),

  ('e0000000-0000-4000-8000-000000000022','Kebakaran Pasar Beringharjo','fire',
   'Kebakaran menghanguskan belasan kios di blok barat. Pedagang menata dagangan yang tersisa di halaman.',
   st_setsrid(st_makepoint(110.3660,-7.7930),4326)::geography, 1000,
   'Gondomanan','Gondomanan','Yogyakarta','DI Yogyakarta',3,'open',
   'posts/2026/11/tangerang-prison-fire.webp',
   now() - interval '16 hours', now() - interval '12 hours 5 minutes','f9315f1c-0a82-4878-afb6-fdd42beac9af'),

  ('e0000000-0000-4000-8000-000000000023','Banjir Palu','flood',
   'Sungai meluap dan merendam permukiman di bantaran. Warga mengungsi ke masjid terdekat.',
   st_setsrid(st_makepoint(119.8700,-0.8917),4326)::geography, 2000,
   'Palu Barat','Palu Barat','Palu','Sulawesi Tengah',3,'open',
   'posts/2026/11/sumbar-flood.webp',
   now() - interval '14 hours', now() - interval '13 hours 40 minutes','d44d757e-affa-477e-a72a-ef5e47336e04');

-- ============================================================ 3. post & foto
--
-- Setiap berita punya minimal satu pengunggah supaya kartu menampilkan
-- "N pelapor" dan halaman detail punya daftar pengunggah. Berita Pantau yang
-- punya bukti belanja diberi beberapa pelapor, karena konfirmasi bukti hanya
-- boleh dilakukan oleh warga yang melaporkan berita itu.
insert into posts (
  id, client_uuid, event_id, author_id, body, location, accuracy_m,
  location_source, place_label, captured_at, is_primary,
  ai_category, ai_confidence, ai_model
) values
  -- Banjir Bandang Gunung Arjuna
  ('f0000000-0000-4000-8000-000000000001','c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'Air bah masuk jam 2 pagi. Tiga dusun terendam, warga mengungsi ke balai desa. Butuh air bersih, selimut, dan makanan bayi.',
   st_setsrid(st_makepoint(112.6006,-7.9006),4326)::geography,12,'device','Dusun Krajan',
   now() - interval '3 days',true,'water',0.91,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000002',
   'e0000000-0000-4000-8000-000000000001','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Jembatan dusun sebelah putus, akses bantuan harus lewat jalan atas. Di posko masjid ada 120 orang, sebagian balita.',
   st_setsrid(st_makepoint(112.6040,-7.8970),4326)::geography,25,'device','Dusun Wetan',
   now() - interval '2 days 20 hours',false,'shelter',0.84,'cb/deepseek-v4.1-flash'),

  -- Kebakaran Pasar Cipulir
  ('f0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000002','18f473eb-851c-4c51-917f-f3bda576c9b2',
   'Api mulai dari los tekstil lalu merambat. Pedagang menyelamatkan dagangan ke jalan, butuh air minum dan alas duduk.',
   st_setsrid(st_makepoint(106.7651,-6.2351),4326)::geography,18,'device','Pasar Cipulir',
   now() - interval '4 days',true,'water',0.89,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000004','c0000000-0000-4000-8000-000000000004',
   'e0000000-0000-4000-8000-000000000002','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Asap masih tebal sampai sore. Warga sekitar butuh masker dan tempat menampung barang yang tersisa.',
   st_setsrid(st_makepoint(106.7655,-6.2346),4326)::geography,30,'device','Cipulir',
   now() - interval '3 days 22 hours',false,'health',0.82,'cb/deepseek-v4.1-flash'),

  -- Gempa Cianjur
  ('f0000000-0000-4000-8000-000000000005','c0000000-0000-4000-8000-000000000005',
   'e0000000-0000-4000-8000-000000000003','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Rumah warga retak dan sebagian roboh. Keluarga memilih tidur di halaman karena takut gempa susulan.',
   st_setsrid(st_makepoint(107.1401,-6.8201),4326)::geography,20,'device','Cugenang',
   now() - interval '5 days',true,'shelter',0.9,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000006','c0000000-0000-4000-8000-000000000006',
   'e0000000-0000-4000-8000-000000000003','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'Jalan desa tertutup material. Butuh terpal, selimut, dan penerangan karena listrik padam.',
   st_setsrid(st_makepoint(107.1408,-6.8195),4326)::geography,35,'device','Cugenang',
   now() - interval '4 days 20 hours',false,'shelter',0.86,'cb/deepseek-v4.1-flash'),

  -- Longsor Cisarua
  ('f0000000-0000-4000-8000-000000000007','c0000000-0000-4000-8000-000000000007',
   'e0000000-0000-4000-8000-000000000004','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Longsor menutup jalur Puncak sejak subuh. Dua dusun terisolasi, warga butuh makanan dan obat.',
   st_setsrid(st_makepoint(106.9401,-6.6901),4326)::geography,22,'device','Cisarua',
   now() - interval '6 days',true,'food',0.88,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000008','c0000000-0000-4000-8000-000000000008',
   'e0000000-0000-4000-8000-000000000004','18f473eb-851c-4c51-917f-f3bda576c9b2',
   'Alat berat baru datang siang ini. Warga bergotong royong membuka jalur setapak untuk motor.',
   st_setsrid(st_makepoint(106.9407,-6.6894),4326)::geography,28,'device','Cisarua',
   now() - interval '5 days 18 hours',false,'other',0.75,'cb/deepseek-v4.1-flash'),

  -- Banjir Tanjung Duren
  ('f0000000-0000-4000-8000-000000000009','c0000000-0000-4000-8000-000000000009',
   'e0000000-0000-4000-8000-000000000005','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Banjir setinggi dada di gang tengah. Warga mengungsi ke musala, butuh selimut, popok, dan air bersih.',
   st_setsrid(st_makepoint(106.7931,-6.1681),4326)::geography,15,'device','Tanjung Duren',
   now() - interval '7 days',true,'water',0.87,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000010','c0000000-0000-4000-8000-000000000010',
   'e0000000-0000-4000-8000-000000000005','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Posko musala sudah penuh, tenda darurat masih kurang. Anak-anak butuh pakaian kering dan susu.',
   st_setsrid(st_makepoint(106.7950,-6.1690),4326)::geography,40,'device','Tanjung Duren',
   now() - interval '6 days 20 hours',false,'clothing',0.81,'cb/deepseek-v4.1-flash'),

  -- Kebakaran Lapas Tangerang (Pantau, punya bukti belanja)
  ('f0000000-0000-4000-8000-000000000011','c0000000-0000-4000-8000-000000000011',
   'e0000000-0000-4000-8000-000000000006','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'Blok hunian habis terbakar. Keluarga korban menunggu di depan gerbang dan butuh air minum serta alas duduk.',
   st_setsrid(st_makepoint(106.6320,-6.1784),4326)::geography,18,'device','Cipondoh',
   now() - interval '9 days',true,'water',0.9,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000012','c0000000-0000-4000-8000-000000000012',
   'e0000000-0000-4000-8000-000000000006','18f473eb-851c-4c51-917f-f3bda576c9b2',
   'Saya membantu pendataan korban di posko keluarga lapas. Butuh air minum dan selimut untuk keluarga yang menunggu.',
   st_setsrid(st_makepoint(106.6324,-6.1782),4326)::geography,18,'device','Cipondoh',
   now() - interval '8 days 20 hours',false,'water',0.85,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000013','c0000000-0000-4000-8000-000000000013',
   'e0000000-0000-4000-8000-000000000006','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Posko keluarga di seberang lapas kekurangan alas tidur. Anak-anak ikut menunggu di luar sejak pagi.',
   st_setsrid(st_makepoint(106.6326,-6.1780),4326)::geography,20,'device','Cipondoh',
   now() - interval '8 days 16 hours',false,'shelter',0.83,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000014','c0000000-0000-4000-8000-000000000014',
   'e0000000-0000-4000-8000-000000000006','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Saya kehilangan kontak dengan saudara di dalam. Mohon informasi jalur pendataan korban.',
   st_setsrid(st_makepoint(106.6328,-6.1788),4326)::geography,24,'device','Cipondoh',
   now() - interval '8 days 12 hours',false,'other',0.78,'cb/deepseek-v4.1-flash'),

  -- Erupsi Gunung Semeru (Pantau)
  ('f0000000-0000-4000-8000-000000000015','c0000000-0000-4000-8000-000000000015',
   'e0000000-0000-4000-8000-000000000007','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Hujan abu sejak subuh, atap rumah tebal abu. Warga butuh masker, air bersih, dan susu untuk anak-anak.',
   st_setsrid(st_makepoint(112.9221,-8.1081),4326)::geography,30,'device','Supiturang',
   now() - interval '8 days',true,'health',0.87,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000016','c0000000-0000-4000-8000-000000000016',
   'e0000000-0000-4000-8000-000000000007','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Barak pengungsian menerima 240 orang. Butuh selimut dan makanan siap saji untuk dua hari ke depan.',
   st_setsrid(st_makepoint(112.9230,-8.1075),4326)::geography,26,'device','Supiturang',
   now() - interval '7 days 20 hours',false,'food',0.84,'cb/deepseek-v4.1-flash'),

  -- Banjir Sumatera Barat (Pantau)
  ('f0000000-0000-4000-8000-000000000017','c0000000-0000-4000-8000-000000000017',
   'e0000000-0000-4000-8000-000000000008','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Banjir merendam jalan kabupaten sejak pagi. Warga di RT 3 belum bisa keluar rumah, butuh makanan dan obat-obatan.',
   st_setsrid(st_makepoint(100.2801,-0.4601),4326)::geography,22,'device','Lubuk Alung',
   now() - interval '7 days',true,'food',0.92,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000018','c0000000-0000-4000-8000-000000000018',
   'e0000000-0000-4000-8000-000000000008','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'Jembatan desa tertutup material. Butuh perahu karet untuk mengevakuasi lansia di dusun seberang.',
   st_setsrid(st_makepoint(100.2808,-0.4606),4326)::geography,32,'device','Lubuk Alung',
   now() - interval '6 days 18 hours',false,'shelter',0.86,'cb/deepseek-v4.1-flash'),

  -- Angin Puting Beliung Sukabumi (Pantau)
  ('f0000000-0000-4000-8000-000000000019','c0000000-0000-4000-8000-000000000019',
   'e0000000-0000-4000-8000-000000000009','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Atap sekolah dan puluhan rumah roboh. Warga bergotong royong membersihkan puing, butuh terpal dan paku.',
   st_setsrid(st_makepoint(106.9201,-6.9201),4326)::geography,20,'device','Cisaat',
   now() - interval '6 days',true,'shelter',0.85,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000020','c0000000-0000-4000-8000-000000000020',
   'e0000000-0000-4000-8000-000000000009','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Pohon tumbang menutup jalan utama. Butuh bantuan alat potong dan makanan untuk relawan.',
   st_setsrid(st_makepoint(106.9206,-6.9196),4326)::geography,28,'device','Cisaat',
   now() - interval '5 days 18 hours',false,'food',0.8,'cb/deepseek-v4.1-flash'),

  -- Empat belas berita Terbaru, satu pengunggah masing-masing.
  ('f0000000-0000-4000-8000-000000000021','c0000000-0000-4000-8000-000000000021',
   'e0000000-0000-4000-8000-000000000010','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Jalur penghubung antar-kecamatan tertimbun material longsor. Belum ada akses alternatif.',
   st_setsrid(st_makepoint(107.0501,-7.2501),4326)::geography,25,'device','Sindangbarang',
   now() - interval '40 hours',true,'other',0.8,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000022','c0000000-0000-4000-8000-000000000022',
   'e0000000-0000-4000-8000-000000000011','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Sungai meluap setelah hujan tiga hari. Ratusan rumah terendam dan warga menampung air bersih.',
   st_setsrid(st_makepoint(96.1001,4.4001),4326)::geography,18,'device','Johan Pahlawan',
   now() - interval '38 hours',true,'water',0.88,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000023','c0000000-0000-4000-8000-000000000023',
   'e0000000-0000-4000-8000-000000000012','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Asap menutup jarak pandang dan sekolah diliburkan. Warga butuh masker dan air bersih.',
   st_setsrid(st_makepoint(102.0001,0.8001),4326)::geography,35,'device','Minas',
   now() - interval '36 hours',true,'health',0.83,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000024','c0000000-0000-4000-8000-000000000024',
   'e0000000-0000-4000-8000-000000000013','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Dinding rumah retak dan satu masjid roboh. Warga memilih tidur di luar rumah.',
   st_setsrid(st_makepoint(116.3001,-8.3501),4326)::geography,22,'device','Tanjung',
   now() - interval '34 hours',true,'shelter',0.86,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000025','c0000000-0000-4000-8000-000000000025',
   'e0000000-0000-4000-8000-000000000014','18f473eb-851c-4c51-917f-f3bda576c9b2',
   'Banjir membawa material kayu menutup jembatan desa. Dua dusun terputus dari pusat kecamatan.',
   st_setsrid(st_makepoint(119.9501,-1.1001),4326)::geography,30,'device','Kulawi',
   now() - interval '32 hours',true,'other',0.82,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000026','c0000000-0000-4000-8000-000000000026',
   'e0000000-0000-4000-8000-000000000015','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Hujan abu menyelimuti lereng selatan. Warga menutup sumur dan memakai masker saat keluar.',
   st_setsrid(st_makepoint(110.4461,-7.5401),4326)::geography,26,'device','Cangkringan',
   now() - interval '30 hours',true,'health',0.87,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000027','c0000000-0000-4000-8000-000000000027',
   'e0000000-0000-4000-8000-000000000016','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Sumber air mengering sejak awal bulan. Warga menempuh enam kilometer untuk mengambil air bersih.',
   st_setsrid(st_makepoint(120.2501,-9.6501),4326)::geography,40,'device','Pandawai',
   now() - interval '28 hours',true,'water',0.9,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000028','c0000000-0000-4000-8000-000000000028',
   'e0000000-0000-4000-8000-000000000017','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Air laut masuk ke permukiman pesisir dan menggenangi sawah. Warga mengungsi ke tempat lebih tinggi.',
   st_setsrid(st_makepoint(110.6401,-6.8901),4326)::geography,20,'device','Sayung',
   now() - interval '26 hours',true,'water',0.85,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000029','c0000000-0000-4000-8000-000000000029',
   'e0000000-0000-4000-8000-000000000018','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Angin merobohkan puluhan atap rumah dan menumbangkan pohon di jalan utama. Warga butuh terpal.',
   st_setsrid(st_makepoint(119.6801,-5.6801),4326)::geography,24,'device','Bangkala',
   now() - interval '24 hours',true,'shelter',0.84,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000030','c0000000-0000-4000-8000-000000000030',
   'e0000000-0000-4000-8000-000000000019','18f473eb-851c-4c51-917f-f3bda576c9b2',
   'Material longsor menutup badan jalan dan menimpa dua rumah. Warga mengungsi ke rumah kerabat.',
   st_setsrid(st_makepoint(119.8201,-3.0701),4326)::geography,22,'device','Rantepao',
   now() - interval '22 hours',true,'shelter',0.83,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000031','c0000000-0000-4000-8000-000000000031',
   'e0000000-0000-4000-8000-000000000020','13879bda-33cd-4e3c-b242-75f9e16d90e2',
   'Drainase meluap dan merendam jalan protokol. Kendaraan tidak bisa lewat sejak pagi.',
   st_setsrid(st_makepoint(124.8401,1.4701),4326)::geography,18,'device','Wenang',
   now() - interval '20 hours',true,'other',0.79,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000032','c0000000-0000-4000-8000-000000000032',
   'e0000000-0000-4000-8000-000000000021','b05ed853-3953-43cf-a671-a8997fe1361f',
   'Getaran meretakkan dinding sekolah dan balai desa. Warga memeriksa bangunan sebelum masuk kembali.',
   st_setsrid(st_makepoint(110.3301,-7.8901),4326)::geography,20,'device','Imogiri',
   now() - interval '18 hours',true,'shelter',0.82,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000033','c0000000-0000-4000-8000-000000000033',
   'e0000000-0000-4000-8000-000000000022','f9315f1c-0a82-4878-afb6-fdd42beac9af',
   'Kebakaran menghanguskan belasan kios di blok barat. Pedagang menata dagangan yang tersisa di halaman.',
   st_setsrid(st_makepoint(110.3661,-7.7931),4326)::geography,15,'device','Gondomanan',
   now() - interval '16 hours',true,'other',0.8,'cb/deepseek-v4.1-flash'),
  ('f0000000-0000-4000-8000-000000000034','c0000000-0000-4000-8000-000000000034',
   'e0000000-0000-4000-8000-000000000023','d44d757e-affa-477e-a72a-ef5e47336e04',
   'Sungai meluap dan merendam permukiman di bantaran. Warga mengungsi ke masjid terdekat.',
   st_setsrid(st_makepoint(119.8701,-0.8918),4326)::geography,20,'device','Palu Barat',
   now() - interval '14 hours',true,'water',0.86,'cb/deepseek-v4.1-flash');

-- Lima foto demo, satu berkas per post (r2_key unik global).
insert into post_media (post_id, r2_key, mime_type, size_bytes, width, height, sort_order)
values
  ('f0000000-0000-4000-8000-000000000001','posts/2026/11/jakarta-flood-2020.webp','image/webp',281396,1600,1200,0),
  ('f0000000-0000-4000-8000-000000000003','posts/2026/11/tangerang-prison-fire.webp','image/webp',280736,1600,1067,0),
  ('f0000000-0000-4000-8000-000000000005','posts/2026/11/sumbar-flood.webp','image/webp',137216,1600,1066,0),
  ('f0000000-0000-4000-8000-000000000007','posts/2026/11/semeru-eruption.webp','image/webp',16384,876,584,0),
  ('f0000000-0000-4000-8000-000000000009','posts/2026/11/jakarta-flood-tanjung-duren.webp','image/webp',670692,1600,2133,0)
on conflict (r2_key) do nothing;

-- ============================================================ 4. dukungan
--
-- Jumlah dukungan berasal dari baris `event_likes`, bukan `update like_count`.
-- Invarian "like_count = jumlah baris" harus benar sejak data lahir. Trigger
-- `fn_sync_like_count` mengisi `reached_leaderboard_at` saat ambang tercapai.
insert into event_likes (event_id, profile_id, created_at)
select v.event_id,
       md5('warga-' || g)::uuid,
       now() - (v.age_hours || ' hours')::interval + (g || ' minutes')::interval
  from (values
    -- Leaderboard
    ('e0000000-0000-4000-8000-000000000001'::uuid, 112, 72),
    ('e0000000-0000-4000-8000-000000000002'::uuid,  87, 96),
    ('e0000000-0000-4000-8000-000000000003'::uuid,  64, 120),
    ('e0000000-0000-4000-8000-000000000004'::uuid,  58, 144),
    ('e0000000-0000-4000-8000-000000000005'::uuid,  52, 168),
    -- Pantau (semuanya ≥ ambang)
    ('e0000000-0000-4000-8000-000000000006'::uuid,  96, 216),
    ('e0000000-0000-4000-8000-000000000007'::uuid,  71, 192),
    ('e0000000-0000-4000-8000-000000000008'::uuid,  60, 168),
    ('e0000000-0000-4000-8000-000000000009'::uuid,  53, 144),
    -- Terbaru (3–40)
    ('e0000000-0000-4000-8000-000000000010'::uuid,  40, 40),
    ('e0000000-0000-4000-8000-000000000011'::uuid,  37, 38),
    ('e0000000-0000-4000-8000-000000000012'::uuid,  34, 36),
    ('e0000000-0000-4000-8000-000000000013'::uuid,  31, 34),
    ('e0000000-0000-4000-8000-000000000014'::uuid,  28, 32),
    ('e0000000-0000-4000-8000-000000000015'::uuid,  25, 30),
    ('e0000000-0000-4000-8000-000000000016'::uuid,  22, 28),
    ('e0000000-0000-4000-8000-000000000017'::uuid,  19, 26),
    ('e0000000-0000-4000-8000-000000000018'::uuid,  16, 24),
    ('e0000000-0000-4000-8000-000000000019'::uuid,  13, 22),
    ('e0000000-0000-4000-8000-000000000020'::uuid,  10, 20),
    ('e0000000-0000-4000-8000-000000000021'::uuid,   7, 18),
    ('e0000000-0000-4000-8000-000000000022'::uuid,   5, 16),
    ('e0000000-0000-4000-8000-000000000023'::uuid,   3, 14)
  ) as v(event_id, n, age_hours)
  cross join lateral generate_series(1, v.n) g
on conflict do nothing;

-- ============================================================ 5. penanggung jawab
--
-- Hanya berita yang sudah mencapai ambang yang bisa diajukan/disetujui, jadi
-- blok ini WAJIB setelah blok dukungan. Satu berita Pantau sengaja punya dua
-- penanggung jawab untuk menguji tampilan "· 2".
insert into pic_assignments (
  id, event_id, distributor_id, status, pitch, applied_at,
  reviewed_by, reviewed_at, approved_at
) values
  ('d0000000-0000-4000-8000-000000000001','e0000000-0000-4000-8000-000000000006',
   'a9fa8043-2f56-41da-9e3c-c38d29a6b29d','approved',
   'Kami sudah menurunkan tim logistik ke lokasi sejak H+1. Akan menangani dua posko utama dan melaporkan setiap pembelian dengan foto struk.',
   now() - interval '8 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   now() - interval '8 days', now() - interval '8 days'),

  ('d0000000-0000-4000-8000-000000000002','e0000000-0000-4000-8000-000000000006',
   '2f0da1a0-677b-42d7-a77b-baf8a9d56a6e','approved',
   'Saya meliput langsung dari lokasi dan akan menyalurkan bantuan pakaian serta perlengkapan tidur lewat posko musholla.',
   now() - interval '7 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   now() - interval '7 days', now() - interval '7 days'),

  ('d0000000-0000-4000-8000-000000000003','e0000000-0000-4000-8000-000000000007',
   '5165d200-f27e-49c6-b740-23c7add9c7ba','approved',
   'Saya relawan lokal Lumajang. Sudah survei barak pengungsian dan akan menyalurkan makanan serta obat lewat jalur alternatif.',
   now() - interval '7 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   now() - interval '7 days', now() - interval '7 days'),

  ('d0000000-0000-4000-8000-000000000004','e0000000-0000-4000-8000-000000000008',
   'a9fa8043-2f56-41da-9e3c-c38d29a6b29d','approved',
   'Tim kami di Padang Pariaman siap menyalurkan logistik pangan ke posko korong.',
   now() - interval '6 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   now() - interval '6 days', now() - interval '6 days'),

  ('d0000000-0000-4000-8000-000000000005','e0000000-0000-4000-8000-000000000009',
   '5165d200-f27e-49c6-b740-23c7add9c7ba','approved',
   'Saya warga Sukabumi dan sudah membantu pembersihan sejak hari pertama. Akan mengelola bantuan terpal dan alat kerja.',
   now() - interval '5 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   now() - interval '5 days', now() - interval '5 days'),

  -- pengajuan yang masih menunggu, untuk demo antrean admin
  ('d0000000-0000-4000-8000-000000000006','e0000000-0000-4000-8000-000000000001',
   '5165d200-f27e-49c6-b740-23c7add9c7ba','applied',
   'Saya warga Malang dan sudah membantu evakuasi di dusun Krajan. Ingin menangani posko balai desa sampai pemulihan selesai.',
   now() - interval '5 hours', null, null, null)
on conflict (event_id, distributor_id) do nothing;

-- ============================================================ 6. posko, kebutuhan, stok
insert into relief_posts (
  id, event_id, name, address, location, radius_m, headcount, capacity,
  origin, status, surveyed_at, created_by
) values
  ('a0000000-0000-4000-8000-000000000001','e0000000-0000-4000-8000-000000000006',
   'Posko Keluarga Lapas','Jl. Raya Cipondoh, seberang gerbang lapas',
   st_setsrid(st_makepoint(106.6322,-6.1786),4326)::geography, 300, 340, 400,'distributor','active',
   now() - interval '8 days','a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),

  ('a0000000-0000-4000-8000-000000000002','e0000000-0000-4000-8000-000000000006',
   'Posko Musholla Al-Ikhlas','Jl. KH Hasyim Ashari, gang samping',
   st_setsrid(st_makepoint(106.6329,-6.1778),4326)::geography, 250, 180, 220,'distributor','active',
   now() - interval '7 days','2f0da1a0-677b-42d7-a77b-baf8a9d56a6e'),

  -- posko yang belum disurvei: tidak muncul di halaman publik
  ('a0000000-0000-4000-8000-000000000003','e0000000-0000-4000-8000-000000000001',
   'Posko Balai Desa Sumberpucung','Dusun Krajan',
   st_setsrid(st_makepoint(112.6008,-7.9008),4326)::geography, 300, 210, null,'reporter','draft',
   null,'1c414d44-911d-4860-a56f-db8e5c43fa2e')
on conflict (id) do nothing;

insert into posko_needs (
  id, posko_id, item_name, category, unit, quantity_needed, quantity_fulfilled, priority, status, note
) values
  ('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','Air mineral','water','dus',300,180,1,'partial','Kebutuhan paling mendesak'),
  ('b0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000001','Selimut','shelter','lembar',340,120,2,'partial',null),
  ('b0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000001','Pakaian anak','clothing','set',200,0,2,'open',null),
  ('b0000000-0000-4000-8000-000000000004','a0000000-0000-4000-8000-000000000001','Makanan siap saji','food','porsi',1000,600,1,'partial',null),
  ('b0000000-0000-4000-8000-000000000005','a0000000-0000-4000-8000-000000000001','Masker','health','box',50,50,3,'fulfilled',null),
  ('b0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000002','Selimut keluarga','shelter','set',180,60,1,'partial',null),
  ('b0000000-0000-4000-8000-000000000007','a0000000-0000-4000-8000-000000000002','Susu bayi','food','kaleng',120,40,1,'partial',null),
  ('b0000000-0000-4000-8000-000000000008','a0000000-0000-4000-8000-000000000002','Obat luka bakar','health','box',30,10,2,'partial',null)
on conflict (id) do nothing;

insert into posko_stock (id, posko_id, item_name, category, unit, quantity, updated_by)
values
  ('b0000000-0000-4000-8000-000000000101','a0000000-0000-4000-8000-000000000001','Air mineral','water','dus',180,'a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),
  ('b0000000-0000-4000-8000-000000000102','a0000000-0000-4000-8000-000000000001','Selimut','shelter','lembar',120,'a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),
  ('b0000000-0000-4000-8000-000000000103','a0000000-0000-4000-8000-000000000001','Makanan siap saji','food','porsi',600,'a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),
  ('b0000000-0000-4000-8000-000000000104','a0000000-0000-4000-8000-000000000002','Perlengkapan tidur','shelter','set',60,'2f0da1a0-677b-42d7-a77b-baf8a9d56a6e'),
  ('b0000000-0000-4000-8000-000000000105','a0000000-0000-4000-8000-000000000002','Susu bayi','food','kaleng',40,'2f0da1a0-677b-42d7-a77b-baf8a9d56a6e')
on conflict (posko_id, item_name) do nothing;

insert into stock_logs (stock_id, delta, reason, note, actor_id)
select s.id, s.quantity, 'opname'::stock_reason, 'Stok awal hasil survei', s.updated_by
  from posko_stock s
 where s.quantity > 0
   and not exists (select 1 from stock_logs l where l.stock_id = s.id);

-- ============================================================ 7. donasi
--
-- Total lunas Rp12.500.000 tersebar di dua penanggung jawab. Ledger diisi
-- trigger `fn_donation_paid` saat status menjadi `paid`, jadi saldo selalu
-- berasal dari ledger, bukan dari angka yang ditulis tangan.
insert into donations (
  id, pic_assignment_id, event_id, posko_id, donor_id, donor_name, is_anonymous,
  amount, status, midtrans_order_id, payment_type, paid_at, claim_token, guest_email
) values
  -- PIC 1 — Yayasan Siaga Nusantara, Kebakaran Lapas Tangerang: Rp8.000.000
  ('90000000-0000-4000-8000-000000000001','d0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000001',
   '18f473eb-851c-4c51-917f-f3bda576c9b2','Ayu Lestari',false,2500000,'paid',
   'JK-DEMO-0001','qris',now() - interval '8 days','tok-demo-0001',null),

  ('90000000-0000-4000-8000-000000000002','d0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000001',
   'f9315f1c-0a82-4878-afb6-fdd42beac9af','Dimas Prakoso',false,1500000,'paid',
   'JK-DEMO-0002','qris',now() - interval '7 days','tok-demo-0002',null),

  ('90000000-0000-4000-8000-000000000003','d0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000001',
   null,'Donatur Anonim',true,3000000,'paid',
   'JK-DEMO-0003','qris',now() - interval '6 days','tok-demo-0003',null),

  ('90000000-0000-4000-8000-000000000004','d0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000001',
   'd44d757e-affa-477e-a72a-ef5e47336e04','Rina Wati',false,1000000,'paid',
   'JK-DEMO-0004','qris',now() - interval '5 days','tok-demo-0004',null),

  -- PIC 3 — Budi Santoso, Erupsi Gunung Semeru: Rp4.500.000
  ('90000000-0000-4000-8000-000000000005','d0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000007',null,
   'b05ed853-3953-43cf-a671-a8997fe1361f','Maya Sari',false,1000000,'paid',
   'JK-DEMO-0005','qris',now() - interval '7 days','tok-demo-0005',null),

  ('90000000-0000-4000-8000-000000000006','d0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000007',null,
   '13879bda-33cd-4e3c-b242-75f9e16d90e2','Hendra Gunawan',false,1500000,'paid',
   'JK-DEMO-0006','qris',now() - interval '6 days','tok-demo-0006',null),

  -- donasi tamu: bahan demo alur klaim (design.md §6.2)
  ('90000000-0000-4000-8000-000000000007','d0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000007',null,
   null,'Tamu Peduli',false,1250000,'paid',
   'JK-DEMO-0007','qris',now() - interval '5 days','tok-demo-0007','tamu@jangkau.test'),

  ('90000000-0000-4000-8000-000000000008','d0000000-0000-4000-8000-000000000003',
   'e0000000-0000-4000-8000-000000000007',null,
   null,'Donatur Anonim',true,750000,'paid',
   'JK-DEMO-0008','qris',now() - interval '4 days','tok-demo-0008',null),

  -- menunggu pembayaran: bahan demo state pending, tidak masuk ledger
  ('90000000-0000-4000-8000-000000000009','d0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000006','a0000000-0000-4000-8000-000000000001',
   'b05ed853-3953-43cf-a671-a8997fe1361f','Maya Sari',false,500000,'pending',
   'JK-DEMO-0009','qris',null,'tok-demo-0009',null)
on conflict (id) do nothing;

update donations
   set expires_at = now() + interval '15 minutes'
 where id = '90000000-0000-4000-8000-000000000009';

-- ============================================================ 8. pencairan + bukti belanja
--
-- Pencairan dibuat `requested` lalu di-update ke `transferred`, supaya trigger
-- ledger ikut jalan. Kalau langsung `transferred`, saldo penanggung jawab akan
-- tampak lebih besar dari yang sebenarnya.
--
-- Saldo PIC 1 = Rp8.000.000, batas 40% = Rp3.200.000, jadi tahap 1 Rp2.800.000
-- lolos dan menyisakan Rp5.200.000.
insert into disbursements (
  id, pic_assignment_id, seq, amount, status, purpose,
  requested_at, approved_by, approved_at, is_simulated
) values
  ('80000000-0000-4000-8000-000000000001','d0000000-0000-4000-8000-000000000001',1,2800000,
   'requested','Pengadaan air mineral, makanan siap saji, selimut, dan masker tahap 1',
   now() - interval '4 days','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4', now() - interval '4 days', true)
on conflict (id) do nothing;

update disbursements
   set status = 'transferred', transferred_at = now() - interval '4 days'
 where id = '80000000-0000-4000-8000-000000000001'
   and status = 'requested'
   and not exists (select 1 from ledger_entries l where l.disbursement_id = disbursements.id);

-- Empat bukti belanja, totalnya tepat sama dengan nominal pencairan.
insert into expenses (
  id, disbursement_id, posko_id, item_name, category, quantity, unit, amount,
  merchant, purchased_at, receipt_r2_key, note, status, created_by
) values
  ('70000000-0000-4000-8000-000000000001','80000000-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-000000000001','Air mineral 200 dus','water',200,'dus',1200000,
   'Toko Sumber Rejeki', current_date - 4,'receipts/demo/air-mineral.webp',
   'Struk asli disimpan di posko','confirmed','a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),

  ('70000000-0000-4000-8000-000000000002','80000000-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-000000000001','Makanan siap saji 100 porsi','food',100,'porsi',800000,
   'Dapur Umum Cipondoh', current_date - 4,'receipts/demo/makanan.webp',
   null,'confirmed','a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),

  ('70000000-0000-4000-8000-000000000003','80000000-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-000000000001','Selimut 120 lembar','shelter',120,'lembar',500000,
   'CV Sandang Jaya', current_date - 3,'receipts/demo/selimut.webp',
   null,'submitted','a9fa8043-2f56-41da-9e3c-c38d29a6b29d'),

  ('70000000-0000-4000-8000-000000000004','80000000-0000-4000-8000-000000000001',
   'a0000000-0000-4000-8000-000000000001','Masker 40 box','health',40,'box',300000,
   'Apotek Sehat', current_date - 3,'receipts/demo/masker.webp',
   null,'submitted','a9fa8043-2f56-41da-9e3c-c38d29a6b29d')
on conflict (id) do nothing;

-- Konfirmasi pelapor: hanya warga yang melaporkan berita itu yang boleh
-- mengonfirmasi, dan penanggung jawab tidak boleh mengonfirmasi belanjanya
-- sendiri. Dua diterima, satu diterima sebagian, satu belum dikonfirmasi.
insert into expense_confirmations (expense_id, profile_id, decision, note, created_at)
values
  ('70000000-0000-4000-8000-000000000001','1c414d44-911d-4860-a56f-db8e5c43fa2e','received',
   'Air mineral sudah sampai di posko, 200 dus sesuai catatan. Terima kasih.', now() - interval '3 days'),
  ('70000000-0000-4000-8000-000000000002','18f473eb-851c-4c51-917f-f3bda576c9b2','received',
   'Makanan siap saji datang pagi ini, jumlahnya sesuai.', now() - interval '2 days 20 hours'),
  ('70000000-0000-4000-8000-000000000003','d44d757e-affa-477e-a72a-ef5e47336e04','partial',
   'Selimut datang 100 lembar, kurang 20 dari catatan.', now() - interval '2 days 12 hours')
on conflict (expense_id, profile_id) do nothing;

-- ============================================================ 9. moderasi & notifikasi
insert into content_reports (id, reporter_id, event_id, reason, note, status, created_at)
values
  ('c1000000-0000-4000-8000-000000000001','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'e0000000-0000-4000-8000-000000000005','duplicate',
   'Sepertinya berita yang sama dengan Banjir Tanjung Duren versi lain. Mohon digabung.',
   'open', now() - interval '2 days')
on conflict (id) do nothing;

-- Notifikasi nyata untuk akun demo, supaya lonceng tidak kosong saat demo.
insert into notifications (id, profile_id, kind, title, body, link, created_at)
values
  ('a1000000-0000-4000-8000-000000000001','a9fa8043-2f56-41da-9e3c-c38d29a6b29d',
   'pic_approved','Pengajuan penanggung jawab disetujui',
   'Kamu disetujui sebagai penanggung jawab untuk Kebakaran Lapas Tangerang.',
   '/bencana/e0000000-0000-4000-8000-000000000006', now() - interval '8 days'),
  ('a1000000-0000-4000-8000-000000000002','1c414d44-911d-4860-a56f-db8e5c43fa2e',
   'post_published','Laporanmu terbit',
   'Laporan Kebakaran Lapas Tangerang sudah terbit dan mendapat dukungan warga.',
   '/bencana/e0000000-0000-4000-8000-000000000006', now() - interval '8 days 12 hours'),
  ('a1000000-0000-4000-8000-000000000003','5f576a43-940f-4c4d-b2f7-f61bc0c8b9c4',
   'verification_pending','Verifikasi menunggu tinjauan',
   'Yayasan Bina Desa mengirim dokumen verifikasi.',
   '/admin', now() - interval '1 day')
on conflict (id) do nothing;

commit;

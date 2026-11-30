import type { RouteConfig } from "@react-router/dev/routes";

export default [
  { index: true, file: "routes/home.tsx" },
  { path: "leaderboard", file: "routes/section-leaderboard.tsx" },
  { path: "pantau", file: "routes/section-pantau.tsx" },
  { path: "bencana/:id", file: "routes/bencana-detail.tsx" },
  { path: "bencana/:id/donasi", file: "routes/donasi-baru.tsx" },
  { path: "donasi/:id", file: "routes/donasi-detail.tsx" },
  { path: "cari", file: "routes/search.tsx" },
  { path: "penyalur/:id", file: "routes/distributor-profile.tsx" },
  { path: "posko/:id", file: "routes/posko-detail.tsx" },

  { path: "masuk", file: "routes/login.tsx" },
  { path: "daftar", file: "routes/register.tsx" },

  // Semua halaman kerja ada di dalam satu kerangka dasbor: sidebar yang sama,
  // penjagaan sesi yang sama, dan tidak ada navbar atau footer pemasaran.
  {
    path: "dashboard",
    file: "routes/dashboard-layout.tsx",
    children: [
      { index: true, file: "routes/dashboard.tsx" },
      { path: "laporan", file: "routes/dashboard-reports.tsx" },
      { path: "donasi", file: "routes/dashboard-donations.tsx" },
      { path: "unggah", file: "routes/unggah.tsx" },
      { path: "konfirmasi", file: "routes/konfirmasi.tsx" },
      { path: "notifikasi", file: "routes/notifikasi.tsx" },
      { path: "profil", file: "routes/saya.tsx" },
      { path: "penyalur", file: "routes/dashboard-distributor.tsx" },
      { path: "pencairan", file: "routes/pencairan.tsx" },
      { path: "admin", file: "routes/admin.tsx" },
    ],
  },

  // Path lama yang masih dirujuk notifikasi tersimpan di database.
  { path: "unggah", file: "routes/redirect-unggah.tsx" },
  { path: "saya", file: "routes/redirect-saya.tsx" },
  { path: "konfirmasi", file: "routes/redirect-konfirmasi.tsx" },
  { path: "notifikasi", file: "routes/redirect-notifikasi.tsx" },
  { path: "pencairan", file: "routes/redirect-pencairan.tsx" },
  { path: "admin", file: "routes/redirect-admin.tsx" },
] satisfies RouteConfig;

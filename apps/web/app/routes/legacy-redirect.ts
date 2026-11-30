import { redirect } from "react-router";

/**
 * Pengalihan untuk path lama yang sekarang hidup di dalam dasbor.
 *
 * Dibutuhkan karena tautan lama benar-benar ada di luar aplikasi: notifikasi
 * yang tersimpan di database menunjuk ke `/admin`, `/konfirmasi`, dan
 * `/pencairan`, dan tautan itu tetap harus mendarat di tempat yang benar
 * setelah halaman dipindah ke `/dashboard/*`.
 *
 * `permanent: false` disengaja: pemindahan ini bagian dari rilis yang masih
 * berubah, jadi peramban tidak boleh mengingatnya selamanya.
 */
export function legacyRedirect(to: string) {
  return () => redirect(to, { status: 307 });
}

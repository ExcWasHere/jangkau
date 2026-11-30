/**
 * Nama tampilan yang diingat browser.
 *
 * Halaman dasbor adalah halaman pertama yang dilihat pengguna setelah masuk, dan
 * judulnya ("Selamat datang, …") adalah elemen LCP. Tanpa nama yang tersedia di
 * server, judul itu baru muncul setelah JavaScript berjalan, sesi dibaca, dan
 * permintaan profil selesai — diukur 4,76 detik pada koneksi lambat.
 *
 * Cookie ini bukan otorisasi: ia hanya teks untuk salam. Nilainya diperbarui
 * setiap kali server mengembalikan nama yang benar, dan dihapus saat keluar.
 */
export const NAME_COOKIE = "jangkau-name";

const MAX_AGE = 60 * 60 * 24 * 365;

export function readNameCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === NAME_COOKIE) {
      const value = rest.join("=");
      if (!value) return null;
      try {
        return decodeURIComponent(value);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function writeNameCookie(name: string): void {
  document.cookie = `${NAME_COOKIE}=${encodeURIComponent(name)}; path=/; max-age=${MAX_AGE}; samesite=lax`;
}

export function clearNameCookie(): void {
  document.cookie = `${NAME_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

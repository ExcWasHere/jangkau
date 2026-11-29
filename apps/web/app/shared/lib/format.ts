/**
 * Format angka, uang, waktu, dan jarak — satu tempat (design.md §10.1 `lib/format.ts`).
 *
 * Semua lewat `Intl`, tidak ada tabel bulan atau pemisah ribuan buatan tangan:
 * itu cara paling andal mendapat format yang benar di `id-ID` dan `en-GB`
 * sekaligus. Nominal memakai `tabular-nums` di CSS supaya tidak bergoyang saat
 * penghitung naik (§3.3).
 */

/** Rupiah tanpa desimal: `Rp1.250.000`. */
export function formatRupiah(value: number, locale = "id-ID"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

/** Angka dengan pemisah ribuan lokal: `1.250`. */
export function formatNumber(value: number, locale = "id-ID"): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * Waktu relatif: "2 jam lalu", "kemarin".
 *
 * `numeric: "auto"` menghasilkan "menit ini" untuk selisih di bawah satu menit,
 * yang terbaca janggal di kartu. Untuk rentang itu dipakai "baru saja".
 */
export function relativeTime(iso: string, locale = "id-ID"): string {
  const diffMs = Date.parse(iso) - Date.now();
  if (Math.abs(diffMs) < 60_000) return locale.startsWith("en") ? "just now" : "baru saja";

  const minutes = Math.round(diffMs / 60_000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["minute", 60],
    ["hour", 24],
    ["day", 30],
    ["month", 12],
  ];

  let value = minutes;
  for (const [unit, step] of units) {
    if (Math.abs(value) < step) return formatter.format(value, unit);
    value = Math.round(value / step);
  }

  return formatter.format(value, "year");
}

/** Tanggal lengkap: `29 November 2026`. */
export function formatDate(iso: string, locale = "id-ID"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

/** Tanggal dan jam: `29 Nov 2026, 14.05`. */
export function formatDateTime(iso: string, locale = "id-ID"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * Jarak yang bisa dibaca: `850 m`, `8,1 km`.
 *
 * Satu desimal hanya dipakai di atas 1 km — "1.250 m" lebih sulit dibandingkan
 * "1,3 km" saat pengguna menilai apakah lokasinya masuk radius bencana.
 */
export function formatDistance(meters: number, locale = "id-ID"): string {
  if (!Number.isFinite(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(meters / 1000)} km`;
}

/** Sisa waktu hitung mundur QRIS: `14:57`. */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Wilayah satu baris: `Malang, Jawa Timur`.
 *
 * `translate` dipakai untuk nama yang punya padanan Inggris baku
 * (`i18n/event-copy.ts`). Tanpa itu, kartu berbahasa Inggris tetap menampilkan
 * "Jakarta Selatan" — setengah terjemahan, dan itu terlihat seperti bug.
 */
export function formatRegion(
  region: { village?: string | null; district?: string | null; regency?: string | null; province?: string | null },
  fallback = "",
  translate?: (name: string | null | undefined) => string | null,
): string {
  const pick = (value: string | null | undefined) => (translate ? translate(value) : value);
  return (
    [pick(region.regency ?? region.district ?? region.village), pick(region.province)]
      .filter(Boolean)
      .join(", ") || fallback
  );
}

import { Link } from "react-router";

/**
 * Satu-satunya tempat wordmark dirender (design.md §2.1).
 *
 * Saat logo asli datang, cukup ganti isi komponen ini. Titik merah 6 px setelah
 * huruf terakhir adalah satu-satunya elemen merek sampai logo tersedia.
 */
const SIZES = {
  sm: { text: "text-[20px]", dot: "h-1.5 w-1.5" },
  md: { text: "text-[32px]", dot: "h-2 w-2" },
  lg: { text: "text-[56px]", dot: "h-2.5 w-2.5" },
} as const;

export function Wordmark({
  size = "sm",
  asLink = true,
  className = "",
}: {
  size?: keyof typeof SIZES;
  asLink?: boolean;
  className?: string;
}) {
  const style = SIZES[size];

  const content = (
    <span
      className={`inline-flex items-baseline font-[var(--font-display)] font-extrabold tracking-[-0.03em] text-ink ${style.text} ${className}`}
    >
      JANGKAU
      <span aria-hidden className={`ml-1 inline-block rounded-full bg-brand ${style.dot}`} />
    </span>
  );

  if (!asLink) return content;

  return (
    /*
     * `-my-2 py-2` memperluas area ketuk ke 44 px tanpa menggeser tata letak:
     * tinggi kotak bertambah 16 px, margin negatif menyerapnya kembali.
     * Wordmark 20 px saja hanya 30 px tinggi — terlalu kecil untuk ibu jari.
     */
    <Link to="/" aria-label="Jangkau, ke beranda" className="-my-2 inline-flex py-2">
      {content}
    </Link>
  );
}

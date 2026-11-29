import { Link } from "react-router";

/**
 * Tombol aksi section (revisi #6).
 *
 * Menggantikan tautan teks "Lihat semua" yang kecil dan mudah terlewat. Gaya
 * garis dengan panah yang bergeser saat hover: jelas bisa diklik, tetapi tidak
 * bersaing dengan tombol merah utama di halaman.
 */
export function SectionAction({
  to,
  children,
  className = "",
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={`group inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface/40 px-5 text-[13.5px] font-semibold text-ink transition-all duration-[var(--t-base)] hover:border-brand hover:bg-brand-soft hover:text-brand-text ${className}`}
    >
      {children}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="h-4 w-4 transition-transform duration-[var(--t-base)] group-hover:translate-x-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h13M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}

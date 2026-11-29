import { Link } from "react-router";

/**
 * Tombol (design.md §5.1).
 *
 * Aturan yang dijaga komponen ini, bukan didisiplinkan per halaman:
 * - `primary` adalah satu-satunya merah, dan hanya boleh satu per layar.
 * - Tinggi 44 px (48 px di ponsel), radius `--r-md`, teks `body-sm` weight 600.
 * - Tidak ada panah di teks tombol dan tidak ada kapital semua.
 * - State fokus selalu terlihat (§9); `disabled` tidak sekadar pudar.
 */
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold transition-colors duration-[var(--t-fast)] disabled:cursor-not-allowed disabled:opacity-45";

const VARIANTS = {
  primary: "bg-brand text-[var(--color-brand-fg)] hover:bg-brand-strong active:bg-brand-press",
  secondary: "border border-line-strong text-ink hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
  danger: "bg-danger-soft text-danger hover:bg-danger/20",
  link: "text-brand-text underline-offset-4 hover:underline",
} as const;

const SIZES = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-5 text-[14px] max-sm:h-12",
  lg: "h-12 px-6 text-[15px]",
} as const;

type Variant = keyof typeof VARIANTS;
type Size = keyof typeof SIZES;

function classes(variant: Variant, size: Size, className: string) {
  return `${BASE} ${VARIANTS[variant]} ${variant === "link" ? "" : SIZES[size]} ${className}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={classes(variant, size, className)} {...props} />;
}

/** Tautan yang tampil sebagai tombol — tetap `<a>` agar bisa dibuka di tab baru. */
export function ButtonLink({
  to,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: {
  to: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Link>, "to" | "className" | "children">) {
  return (
    <Link to={to} className={classes(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

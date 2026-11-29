/**
 * Lencana dan chip (design.md §5.3).
 *
 * `caption` 12/16 weight 600, radius penuh, sentence case. Warna tidak pernah
 * dipakai sebagai satu-satunya pembeda: teksnya selalu menyebut status.
 */
const TONES = {
  leaderboard: "bg-brand-soft text-brand-text",
  pantau: "bg-ok-soft text-ok",
  terbaru: "bg-surface-3 text-muted",
  reached: "bg-surface-3 text-rank-1",
  pic: "bg-ok-soft text-ok",
  noPic: "bg-warn-soft text-warn",
  verified: "bg-info-soft text-info",
  badge: "bg-surface-3 text-muted",
  simulated: "bg-warn-soft text-warn",
  soon: "bg-warn-soft text-warn",
  raised: "bg-ok-soft text-ok",
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({
  tone = "badge",
  onPhoto = false,
  className = "",
  children,
}: {
  tone?: BadgeTone;
  /**
   * Lencana di atas foto memakai latar solid, bukan warna lembut: foto bencana
   * sering terang (langit, jalan berdebu), dan teks 12 px di atas `brand-soft`
   * tidak mencapai kontras 4,5:1 di sana.
   */
  onPhoto?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full px-2 text-[12px] font-semibold leading-none ${
        onPhoto ? `bg-canvas/90 ${PHOTO_TEXT[tone]}` : TONES[tone]
      } ${className}`}
    >
      {children}
    </span>
  );
}

/** Warna teks versi latar solid, dipilih agar tetap ≥ 4,5:1 di atas `--bg`. */
const PHOTO_TEXT: Record<BadgeTone, string> = {
  leaderboard: "text-brand-text",
  pantau: "text-ok",
  terbaru: "text-muted",
  reached: "text-rank-1",
  pic: "text-ok",
  noPic: "text-warn",
  verified: "text-info",
  badge: "text-muted",
  simulated: "text-warn",
  soon: "text-warn",
  raised: "text-ok",
};

/**
 * Chip filter satu-pilihan (§5.8). Tinggi 36 px dengan area sentuh 44 px lewat
 * padding vertikal; terpilih memakai `--surface-3` + garis bawah `--brand`.
 */
export function Chip({
  active = false,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex h-9 items-center rounded-full px-3 text-[13px] font-semibold transition-colors ${
        active
          ? "bg-surface-3 text-ink shadow-[inset_0_-2px_0_var(--color-brand)]"
          : "text-muted hover:bg-surface-2 hover:text-ink"
      } ${className}`}
      {...props}
    />
  );
}

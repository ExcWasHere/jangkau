/**
 * Motif megamendung (design.md §2.2).
 *
 * Selalu CSS mask lewat kelas `.pattern` di `app.css`, tidak pernah
 * `background-image: url(...)` langsung — dengan begitu warnanya mengikuti token
 * dan otomatis ikut tema.
 *
 * Area terlarang: di belakang paragraf, di belakang tabel admin, dan di mana pun
 * ada teks kecil. Opacity maksimum 0,10 dan hanya di hero, halaman masuk, serta
 * layar pembuka.
 */
export function Megamendung({
  opacity = 0.06,
  size = 260,
  drift = false,
  fade = false,
  className = "",
  children,
}: {
  opacity?: number;
  size?: number;
  drift?: boolean;
  fade?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`pattern ${fade ? "pattern-fade" : ""} ${drift ? "pattern-drift" : ""} ${className}`}
      style={
        {
          "--pattern-o": opacity,
          "--pattern-size": `${size}px`,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

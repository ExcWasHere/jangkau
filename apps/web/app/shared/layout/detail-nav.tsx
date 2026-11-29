import { Link, useNavigate } from "react-router";

import { useT } from "~/i18n";
import { NotificationBell } from "~/features/notifications/bell";
import { PreferencesMenu } from "./preferences";
import { Wordmark } from "~/shared/ui/wordmark";

/**
 * Navbar khusus halaman detail (revisi #12).
 *
 * Halaman detail butuh satu jalan kembali yang jelas, bukan navbar berisi enam
 * tautan bagian landing. Gaya kacanya sama dengan navbar global supaya
 * perpindahan halaman tidak terasa seperti pindah aplikasi.
 *
 * Hanya ada **satu** tombol kembali di seluruh halaman; tautan "Kembali ke
 * beranda" di dasar konten dihapus.
 */
export function DetailNav() {
  const { t } = useT();
  const navigate = useNavigate();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] px-3 pt-3 sm:px-4 sm:pt-4">
      <header className="glass glass-sheen pointer-events-auto mx-auto flex h-14 w-full max-w-[var(--w-content)] items-center gap-3 rounded-full pl-2 pr-2 sm:h-16 sm:pl-3 sm:pr-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
          className="group flex h-10 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-ink transition-colors hover:bg-surface-2/70"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-4 w-4 transition-transform duration-[var(--t-base)] group-hover:-translate-x-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H6M12 18l-6-6 6-6" />
          </svg>
          {t("detail.back")}
        </button>

        <span aria-hidden className="h-5 w-px bg-line" />

        <div className="hidden sm:block">
          <Wordmark />
        </div>

        <div className="ml-auto flex items-center gap-1">
          <NotificationBell />
          <div className="hidden lg:block">
            <PreferencesMenu />
          </div>
        </div>
      </header>
    </div>
  );
}

/** Tautan kecil di dalam konten; dipakai untuk "buka semua laporan" dsb. */
export function TextLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}

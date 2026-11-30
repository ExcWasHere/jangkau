import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { useSignOut } from "~/features/auth/session";
import { useT, type DictKey } from "~/i18n";
import { Megamendung } from "~/shared/ui/megamendung";
import { PreferencesInline } from "./preferences";

/**
 * Satu baris menu. `href` boleh anchor (`#leaderboard`) di landing atau rute
 * (`/cari`) di halaman lain; keduanya dirender sebagai elemen yang tepat
 * sehingga navigasi keyboard dan tautan yang bisa dibuka di tab baru tetap utuh.
 */
export type MenuLink = { href: string; labelKey: DictKey };

/**
 * Menu ponsel (design.md §4.2): sheet penuh layar dari kanan, motif 0,06,
 * fokus terperangkap, `Esc` menutup, dan tautan bagian berukuran `h2`.
 *
 * Scroll latar dikunci selama terbuka. Tanpa itu, pengguna bisa menggulir
 * halaman di belakang panel dan kehilangan konteks.
 */
export function MobileMenu({
  open,
  onClose,
  links,
  signedIn,
  back = false,
  onBack,
}: {
  open: boolean;
  onClose: () => void;
  links: MenuLink[];
  signedIn: boolean;
  /** Halaman detail: tampilkan tombol kembali di samping wordmark. */
  back?: boolean;
  onBack?: () => void;
}) {
  const { t } = useT();
  const { signOut, busy: signingOut } = useSignOut();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      // Fokus terperangkap: Tab dari elemen terakhir kembali ke awal.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("nav.openMenu")}
      className="fixed inset-0 z-[var(--z-sheet)] lg:hidden"
    >
      <Megamendung opacity={0.06} size={260} className="flex h-full flex-col bg-canvas">
        <div ref={panelRef} className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            <div className="flex items-center gap-1">
              {back && onBack ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBack();
                  }}
                  aria-label={t("detail.back")}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-2"
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 12H6M12 18l-6-6 6-6" />
                  </svg>
                </button>
              ) : null}
              <span className="text-[20px] font-extrabold tracking-[-0.03em]">JANGKAU</span>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t("nav.closeMenu")}
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] text-muted hover:bg-surface-2 hover:text-ink"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 pb-6">
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  {link.href.startsWith("#") ? (
                    <a
                      href={link.href}
                      onClick={onClose}
                      className="flex min-h-14 items-center text-[24px] font-semibold leading-tight text-ink hover:text-brand-text"
                    >
                      {t(link.labelKey)}
                    </a>
                  ) : (
                    <Link
                      to={link.href}
                      onClick={onClose}
                      className="flex min-h-14 items-center text-[24px] font-semibold leading-tight text-ink hover:text-brand-text"
                    >
                      {t(link.labelKey)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6">
              <PreferencesInline />
              <Link
                to={signedIn ? "/dashboard/unggah" : "/masuk"}
                onClick={onClose}
                className="flex h-12 w-full items-center justify-center rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)]"
              >
                {signedIn ? t("nav.upload") : t("nav.signIn")}
              </Link>
              {signedIn ? (
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => {
                    onClose();
                    void signOut();
                  }}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong text-[15px] font-semibold text-muted transition-colors hover:border-danger/50 hover:text-danger disabled:opacity-45"
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 17l5-5-5-5M20 12H9M12 3H6a2 2 0 00-2 2v14a2 2 0 002 2h6" />
                  </svg>
                  {t("nav.signOut")}
                </button>
              ) : null}
            </div>
          </nav>
        </div>
      </Megamendung>
    </div>
  );
}

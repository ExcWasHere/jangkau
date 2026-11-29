import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { useAuthState } from "~/features/auth/session";
import { useMe } from "~/features/auth/use-me";
import { NotificationBell } from "~/features/notifications/bell";
import { useT } from "~/i18n";
import { useScrollSpy } from "~/shared/hooks/use-scroll-spy";
import { Wordmark } from "~/shared/ui/wordmark";
import { MobileMenu, type MenuLink } from "./mobile-menu";
import { PreferencesMenu } from "./preferences";

/** Enam bagian landing, sesuai design.md §4.3 peta id. */
const LANDING_LINKS: MenuLink[] = [
  { href: "#kenapa", labelKey: "landing.navWhy" },
  { href: "#fitur", labelKey: "landing.navFeatures" },
  { href: "#cara-pakai", labelKey: "landing.navHow" },
  { href: "#leaderboard", labelKey: "landing.navBoard" },
  { href: "#pantau", labelKey: "landing.navMonitor" },
  { href: "#semua", labelKey: "landing.navAll" },
];

/** Halaman selain landing memakai tautan rute biasa, bukan anchor. */
const ROUTE_LINKS: MenuLink[] = [
  { href: "/leaderboard", labelKey: "nav.leaderboard" },
  { href: "/pantau", labelKey: "nav.pantau" },
  { href: "/cari", labelKey: "shell.navSearch" },
];

/** Id bagian untuk scroll-spy; diturunkan dari tautan anchor. */
const SECTION_IDS = LANDING_LINKS.map((link) => link.href.slice(1));

/**
 * Navbar mengambang bergaya kaca (glassmorphism).
 *
 * Satu elemen kaca per layar, dan hanya elemen ini yang memakai
 * `backdrop-filter` — itu batas anggaran performa di §3.5.4. Latar kaca tetap
 * diberi warna dasar 55% sehingga teks tidak kehilangan kontras di peramban
 * tanpa dukungan `backdrop-filter`, dan mode hemat mematikannya sepenuhnya.
 */
export function Navbar({ signedIn }: { signedIn: boolean }) {
  const { t } = useT();
  const { me } = useMe();
  const location = useLocation();
  const onLanding = location.pathname === "/";
  const active = useScrollSpy(SECTION_IDS);

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Sembunyi saat scroll turun hanya di bawah 1024 px, dan tidak pernah saat
  // menu terbuka. Di desktop navbar selalu tersedia.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y > 24);
        const belowDesktop = window.innerWidth < 1024;
        setHidden(belowDesktop && !menuOpen && y > lastY && y > 240);
        lastY = y;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [menuOpen]);

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] px-3 pt-3 transition-transform duration-[var(--t-base)] sm:px-4 sm:pt-4 ${
          hidden ? "-translate-y-[120%]" : "translate-y-0"
        }`}
      >
        <header
          className={`glass glass-sheen pointer-events-auto mx-auto flex h-14 w-full max-w-[var(--w-content)] items-center gap-3 rounded-full pl-4 pr-2 transition-shadow duration-[var(--t-base)] sm:h-16 sm:pl-6 sm:pr-3 ${
            scrolled ? "shadow-[0_16px_40px_-24px_rgb(0_0_0/0.9)]" : ""
          }`}
        >
          <Wordmark />

          <nav aria-label={t("landing.allTitle")} className="ml-2 hidden items-center gap-1 lg:flex">
            {onLanding
              ? LANDING_LINKS.map((link) => {
                  const id = link.href.slice(1);
                  const isActive = active === id;
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? "true" : undefined}
                      className={`group relative rounded-full px-3 py-2 text-[13.5px] transition-colors ${
                        isActive ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {t(link.labelKey)}
                      <span
                        aria-hidden
                        className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand transition-transform duration-[var(--t-base)] ${
                          isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"
                        }`}
                      />
                    </a>
                  );
                })
              : ROUTE_LINKS.map((link) => (
                  <NavLink
                    key={link.href}
                    to={link.href}
                    className={({ isActive }) =>
                      `rounded-full px-3 py-2 text-[13.5px] transition-colors ${
                        isActive ? "bg-surface-2/70 text-ink" : "text-muted hover:text-ink"
                      }`
                    }
                  >
                    {t(link.labelKey)}
                  </NavLink>
                ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <div className="hidden lg:block">
              <PreferencesMenu />
            </div>

            {signedIn ? (
              <Link
                to="/unggah"
                className="group ml-1 hidden h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-[13.5px] font-semibold text-[var(--color-brand-fg)] transition-transform duration-[var(--t-fast)] hover:scale-[1.03] hover:bg-brand-strong active:scale-[0.99] sm:inline-flex"
              >
                {t("nav.upload")}
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="h-4 w-4 transition-transform duration-[var(--t-fast)] group-hover:translate-x-0.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M5 12h13M13 6l6 6-6 6" />
                </svg>
              </Link>
            ) : (
              <Link
                to="/masuk"
                className="ml-1 hidden h-10 items-center rounded-full bg-brand px-5 text-[13.5px] font-semibold text-[var(--color-brand-fg)] transition-transform duration-[var(--t-fast)] hover:scale-[1.03] hover:bg-brand-strong active:scale-[0.99] sm:inline-flex"
              >
                {t("nav.signIn")}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t("nav.openMenu")}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:hidden"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </header>
      </div>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        links={onLanding ? LANDING_LINKS : ROUTE_LINKS}
        signedIn={signedIn}
      />
    </>
  );
}

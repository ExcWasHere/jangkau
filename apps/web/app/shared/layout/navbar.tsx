import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";

import { useAuthState } from "~/features/auth/session";
import { useMe } from "~/features/auth/use-me";
import { NotificationBell } from "~/features/notifications/bell";
import { useT } from "~/i18n";
import { useScrollSpy } from "~/shared/hooks/use-scroll-spy";
import { Megamendung } from "~/shared/ui/megamendung";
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

const ROUTE_LINKS: MenuLink[] = [
  { href: "/leaderboard", labelKey: "nav.leaderboard" },
  { href: "/pantau", labelKey: "nav.pantau" },
  { href: "/cari", labelKey: "shell.navSearch" },
];

/** Id bagian untuk scroll-spy; diturunkan dari tautan anchor. */
const SECTION_IDS = LANDING_LINKS.map((link) => link.href.slice(1));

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

  // Solid setelah 48 px (§4.2 perilaku 1); sembunyi saat scroll turun hanya di
  // bawah 1024 px, dan tidak pernah saat menu terbuka.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y > 48);
        const belowDesktop = window.innerWidth < 1024;
        setHidden(belowDesktop && !menuOpen && y > lastY && y > 200);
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

  const headerClass = [
    "sticky top-0 z-[var(--z-header)] transition-transform duration-[var(--t-base)]",
    hidden ? "-translate-y-full" : "translate-y-0",
    scrolled ? "border-b border-line bg-canvas/92 backdrop-blur-none" : "bg-transparent",
  ].join(" ");

  return (
    <>
      <header className={headerClass}>
        <div className="mx-auto flex h-14 w-full max-w-[var(--w-content)] items-center gap-4 px-4 lg:h-16 lg:px-8">
          <Wordmark />

          <nav aria-label={t("landing.allTitle")} className="hidden items-center gap-6 lg:flex">
            {onLanding
              ? LANDING_LINKS.map((link) => {
                  const id = link.href.slice(1);
                  const isActive = active === id;
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? "true" : undefined}
                      className={`relative py-2 text-[14px] transition-colors ${
                        isActive ? "font-semibold text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {t(link.labelKey)}
                      <span
                        aria-hidden
                        className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-brand transition-opacity ${
                          isActive ? "opacity-100" : "opacity-0"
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
                      `py-2 text-[14px] transition-colors ${
                        isActive ? "font-semibold text-ink" : "text-muted hover:text-ink"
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
              <>
                <Link
                  to="/unggah"
                  className="hidden h-11 items-center rounded-[var(--radius-md)] bg-brand px-4 text-[14px] font-semibold text-[var(--color-brand-fg)] hover:bg-brand-strong sm:inline-flex"
                >
                  {t("nav.upload")}
                </Link>
                <Link
                  to="/saya"
                  className="hidden max-w-[140px] truncate text-[14px] text-muted hover:text-ink lg:block"
                >
                  {me?.displayName ?? t("nav.account")}
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/masuk"
                  className={`hidden h-11 items-center rounded-[var(--radius-md)] px-4 text-[14px] font-semibold transition-colors sm:inline-flex ${
                    // Satu merah per layar: selama hero terlihat, hero yang
                    // memegang tombol merah, jadi navbar memakai gaya garis.
                    onLanding && !scrolled
                      ? "border border-line-strong text-ink hover:bg-surface-2"
                      : "bg-brand text-[var(--color-brand-fg)] hover:bg-brand-strong"
                  }`}
                >
                  {t("nav.signIn")}
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t("nav.openMenu")}
              aria-expanded={menuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] text-muted hover:bg-surface-2 hover:text-ink lg:hidden"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>

        {scrolled && <Megamendung opacity={0.04} size={260} className="pointer-events-none absolute inset-0 -z-10 hidden lg:block" />}
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        links={onLanding ? LANDING_LINKS : ROUTE_LINKS}
        signedIn={signedIn}
      />
    </>
  );
}

import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";

import { useAuthState, useSignOut } from "~/features/auth/session";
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

const SECTION_IDS = LANDING_LINKS.map((link) => link.href.slice(1));

/**
 * Navbar mengambang bergaya kaca (glassmorphism).
 *
 * Susunan tiga kolom: wordmark di kiri, tautan di tengah, aksi di kanan. Versi
 * sebelumnya menaruh tautan menempel pada wordmark dan menyisakan ruang kosong
 * besar di tengah — terlihat seperti tata letak yang belum selesai.
 *
 * `back` menambahkan tombol kembali di kiri wordmark. Halaman detail memakai
 * navbar yang sama persis dengan landing (isi tidak dikurangi) ditambah satu
 * tombol itu, supaya perpindahan halaman tidak terasa seperti pindah aplikasi.
 */
export function Navbar({ signedIn, back = false }: { signedIn: boolean; back?: boolean }) {
  const { t } = useT();
  const { me } = useMe();
  const { signOut, busy: signingOut } = useSignOut();
  const location = useLocation();
  const navigate = useNavigate();
  const onLanding = location.pathname === "/";
  const active = useScrollSpy(SECTION_IDS);

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  /*
   * Navbar **tidak pernah** disembunyikan saat menggulir. Versi sebelumnya
   * menyembunyikannya di bawah 1024 px, dan pada layar dengan penskalaan
   * tampilan itu berarti navbar menghilang begitu pengguna menggulir sedikit —
   * terlihat seperti tata letak yang bergeser. Satu-satunya perubahan saat
   * menggulir adalah bayangan, yang menandakan halaman sudah bergerak.
   */
  useEffect(() => {
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled(window.scrollY > 24);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const links = onLanding ? LANDING_LINKS : ROUTE_LINKS;

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-header)] px-3 pt-3 sm:px-4 sm:pt-4"
      >
        {/*
          Selubung gradien setinggi navbar + celahnya. Tanpa ini, teks yang
          tergulir tampak menyembul di celah 12 px antara tepi layar dan pil
          kaca — terlihat seperti lapisan yang bocor.
        */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[4.5rem] bg-gradient-to-b from-canvas via-canvas/85 to-transparent sm:h-[5.5rem]"
        />
        <header
          className={`glass glass-sheen pointer-events-auto mx-auto grid h-14 w-full max-w-[var(--w-content)] grid-cols-[auto_1fr_auto] items-center gap-2 rounded-full pl-2 pr-2 transition-shadow duration-[var(--t-base)] sm:h-16 sm:pl-3 ${
            scrolled ? "shadow-[0_16px_40px_-24px_rgb(0_0_0/0.9)]" : ""
          }`}
        >
          <div className="flex min-w-0 items-center gap-1">
            {back ? (
              <button
                type="button"
                onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
                aria-label={t("detail.back")}
                title={t("detail.back")}
                className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2/70"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="h-5 w-5 transition-transform duration-[var(--t-base)] group-hover:-translate-x-0.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H6M12 18l-6-6 6-6" />
                </svg>
              </button>
            ) : null}
            <span className={back ? "hidden sm:inline-flex" : "inline-flex"}>
              <Wordmark />
            </span>
          </div>

          {/* Tautan tepat di tengah: kolom `1fr` di kedua sisi menyeimbangkan. */}
          <nav aria-label={t("landing.allTitle")} className="hidden justify-center lg:flex">
            <div className="flex items-center gap-0.5">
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
                : links.map((link) => (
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
            </div>
          </nav>

          <div className="flex items-center justify-end gap-1">
            <NotificationBell />
            <PreferencesMenu />

            {signedIn ? (
              <>
                <Link
                  to="/dashboard"
                  className="ml-1 hidden h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13.5px] font-semibold text-ink transition-colors hover:border-brand hover:text-brand-text lg:inline-flex"
                >
                  {t("dash.title")}
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  disabled={signingOut}
                  aria-label={t("nav.signOut")}
                  title={t("nav.signOut")}
                  className="hidden h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-danger disabled:opacity-45 lg:inline-flex"
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 17l5-5-5-5M20 12H9M12 3H6a2 2 0 00-2 2v14a2 2 0 002 2h6" />
                  </svg>
                </button>
                <Link
                  to="/dashboard/unggah"
                  className="group hidden h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-[13.5px] font-semibold text-[var(--color-brand-fg)] transition-transform duration-[var(--t-fast)] hover:scale-[1.03] hover:bg-brand-strong active:scale-[0.99] sm:inline-flex"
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
              </>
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
        links={links}
        signedIn={signedIn}
        back={back}
        onBack={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
      />
    </>
  );
}

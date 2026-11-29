import { Link } from "react-router";

import { useT } from "~/i18n";
import { Megamendung } from "~/shared/ui/megamendung";
import { Wordmark } from "~/shared/ui/wordmark";
import { PreferencesMenu } from "./preferences";

/**
 * Footer (design.md §4.4).
 *
 * Tautan hanya ke halaman yang benar-benar ada — tidak ada tautan mati. Catatan
 * jujur tentang data sintetis dan mode simulasi selalu tampil, bukan bagian yang
 * bisa disembunyikan.
 */
export function Footer({ signedIn }: { signedIn: boolean }) {
  const { t } = useT();

  const explore = [
    { to: "/leaderboard", label: t("nav.leaderboard") },
    { to: "/pantau", label: t("nav.pantau") },
    { to: "/cari", label: t("shell.navSearch") },
  ];

  const platform = signedIn
    ? [
        { to: "/unggah", label: t("nav.upload") },
        { to: "/dashboard", label: t("dashboard.title") },
        { to: "/notifikasi", label: t("notifications.title") },
      ]
    : [{ to: "/masuk", label: t("nav.signIn") }];

  return (
    <footer className="mt-16 border-t border-line">
      <Megamendung opacity={0.06} size={260} className="h-16 w-full lg:h-24" />

      <div className="mx-auto grid w-full max-w-[var(--w-content)] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="flex flex-col gap-3">
          <Wordmark size="md" asLink={false} />
          <p className="max-w-[28ch] text-[14px] text-muted">{t("landing.heroSub")}</p>
          <div className="mt-1 flex items-center gap-2">
            <PreferencesMenu />
          </div>
        </div>

        <nav aria-label={t("shell.footerExplore")} className="flex flex-col gap-2">
          <h2 className="text-[13px] font-semibold text-ink">{t("shell.footerExplore")}</h2>
          {explore.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="flex min-h-11 items-center text-[14px] text-muted hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <nav aria-label={t("shell.footerPlatform")} className="flex flex-col gap-2">
          <h2 className="text-[13px] font-semibold text-ink">{t("shell.footerPlatform")}</h2>
          {platform.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="flex min-h-11 items-center text-[14px] text-muted hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-2">
          <h2 className="text-[13px] font-semibold text-ink">{t("shell.footerAbout")}</h2>
          <p className="text-[14px] text-muted">{t("shell.footerTeam")}</p>
          <p className="text-[14px] text-muted">{t("shell.footerCampus")}</p>
          <p className="text-[14px] text-muted">{t("shell.footerEvent")}</p>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[var(--w-content)] flex-wrap items-center gap-4 px-4 py-6 text-[12px] text-subtle lg:px-8">
          <p className="max-w-[62ch]">{t("shell.footerNote")}</p>
          <span className="ml-auto">{t("shell.footerCopyright")}</span>
          <a
            href="#atas"
            className="flex min-h-11 items-center gap-1 rounded-[var(--radius-md)] border border-line-strong px-3 text-[13px] font-semibold text-ink hover:bg-surface-2"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
            {t("shell.toTop")}
          </a>
        </div>
      </div>
    </footer>
  );
}

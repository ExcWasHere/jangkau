import { Link } from "react-router";

import { useT } from "~/i18n";
import { Megamendung } from "~/shared/ui/megamendung";
import { Wordmark } from "~/shared/ui/wordmark";

/**
 * Footer (design.md §4.4, revisi).
 *
 * Susunannya mengikuti footer perusahaan besar: merek dan satu kalimat di kiri,
 * lalu kolom tautan yang benar-benar ada. Yang dihapus dari versi sebelumnya:
 * pemilih bahasa (sudah ada di navbar), catatan prototipe, dan tombol "Ke atas"
 * berteks — sisanya satu tombol bundar ikon saja supaya konsisten.
 *
 * Tidak ada tautan mati: setiap tujuan di sini adalah rute yang hidup.
 */
export function Footer({ signedIn }: { signedIn: boolean }) {
  const { t } = useT();

  const columns = [
    {
      title: t("shell.footerExplore"),
      links: [
        { to: "/#kenapa", label: t("landing.navWhy") },
        { to: "/#fitur", label: t("landing.navFeatures") },
        { to: "/#cara-pakai", label: t("landing.navHow") },
      ],
    },
    {
      title: t("shell.footerReports"),
      links: [
        { to: "/leaderboard", label: t("nav.leaderboard") },
        { to: "/pantau", label: t("nav.pantau") },
        { to: "/cari", label: t("landing.allTitle") },
      ],
    },
    {
      title: t("shell.footerDistributors"),
      links: signedIn
        ? [
            { to: "/dashboard/unggah", label: t("nav.upload") },
            { to: "/dashboard", label: t("dashboard.title") },
            { to: "/dashboard/pencairan", label: t("funds.title") },
          ]
        : [
            { to: "/masuk", label: t("nav.signIn") },
            { to: "/daftar", label: t("nav.signUp") },
            { to: "/dashboard", label: t("dashboard.title") },
          ],
    },
  ];

  return (
    <footer className="relative mt-20 border-t border-line">
      <Megamendung opacity={0.05} size={260} className="w-full">
        <div className="mx-auto grid w-full max-w-[var(--w-content)] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] lg:px-8">
          <div className="flex flex-col gap-4">
            <Wordmark size="md" asLink={false} />
            <p className="max-w-[34ch] text-[14px] leading-relaxed text-muted">
              {t("landing.heroSub")}
            </p>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-1">
              <h2 className="mb-2 text-[13px] font-semibold text-ink">{column.title}</h2>
              {column.links.map((link) => (
                <Link
                  key={`${column.title}-${link.to}`}
                  to={link.to}
                  className="flex min-h-10 items-center text-[14px] text-muted transition-colors hover:text-ink"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
      </Megamendung>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[var(--w-content)] items-center gap-4 px-4 py-6 lg:px-8">
          <p className="text-[12px] text-subtle">{t("shell.footerCopyright")}</p>
          <a
            href="#atas"
            aria-label={t("shell.toTop")}
            title={t("shell.toTop")}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-ink transition-all duration-[var(--t-base)] hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft hover:text-brand-text"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}

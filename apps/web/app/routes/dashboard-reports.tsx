import { Link } from "react-router";
import type { Route } from "./+types/dashboard-reports";

import { useDashboard } from "~/features/dashboard/context";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { formatNumber, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("dash.myReports")} — ${t("meta.eventTitleSuffix")}` }];
}

const STATUS_KEYS: Record<string, "dash.statusPublished" | "dash.statusHidden" | "dash.statusRemoved"> = {
  published: "dash.statusPublished",
  hidden: "dash.statusHidden",
  removed: "dash.statusRemoved",
};

/** Daftar seluruh laporan pengguna. Ringkasannya ada di `/dashboard`. */
export default function DashboardReports() {
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { summary } = useDashboard();

  if (!summary) return null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]">
          {t("dash.myReports")}
        </h1>
        <p className="text-[14px] text-muted">{t("dash.reportsIntro")}</p>
      </header>

      {summary.reporter.posts.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong px-5 py-10 text-center">
          <p className="text-[14px] text-muted">{t("dash.myReportsEmpty")}</p>
          <Link
            to="/dashboard/unggah"
            className="mt-3 inline-flex h-10 items-center rounded-[var(--radius-md)] bg-brand px-4 text-[13px] font-semibold text-[var(--color-brand-fg)]"
          >
            {t("dash.quickUpload")}
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {summary.reporter.posts.map((post) => (
            <li
              key={post.id}
              className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/bencana/${post.eventId}`}
                  className="text-[15px] font-semibold text-ink hover:text-brand-text"
                >
                  {post.eventTitle ?? t("common.locationUnknown")}
                </Link>
                <Badge tone={post.status === "published" ? "pantau" : "badge"}>
                  {t(STATUS_KEYS[post.status] ?? "dash.statusPublished")}
                </Badge>
                {post.needsReview ? <Badge tone="simulated">{t("dash.needsReview")}</Badge> : null}
                <span className="ml-auto text-[12px] text-subtle">
                  {relativeTime(post.createdAt, intl)}
                </span>
              </div>
              <p className="line-clamp-3 text-[13px] leading-relaxed text-muted">{post.excerpt}</p>
              <p className="text-[12px] tabular-nums text-subtle">
                {formatNumber(post.eventLikeCount, intl)} {t("feed.supportLabel")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

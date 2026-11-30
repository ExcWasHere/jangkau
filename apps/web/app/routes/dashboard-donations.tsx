import { Link } from "react-router";
import type { Route } from "./+types/dashboard-donations";

import { useDashboard } from "~/features/dashboard/context";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { formatRupiah, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("dash.myDonations")} — ${t("meta.eventTitleSuffix")}` }];
}

/** Riwayat donasi pengguna. Ringkasannya ada di `/dashboard`. */
export default function DashboardDonations() {
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { summary } = useDashboard();

  if (!summary) return null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]">
          {t("dash.myDonations")}
        </h1>
        <p className="text-[14px] text-muted">
          {t("dash.donationsIntro", { total: formatRupiah(summary.donor.totalDonated, intl) })}
        </p>
      </header>

      {summary.donor.donations.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong px-5 py-10 text-center">
          <p className="text-[14px] text-muted">{t("dash.myDonationsEmpty")}</p>
          <Link
            to="/pantau"
            className="mt-3 inline-flex h-10 items-center rounded-[var(--radius-md)] border border-line-strong px-4 text-[13px] font-semibold text-ink"
          >
            {t("dash.quickBrowse")}
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
          {summary.donor.donations.map((donation) => (
            <li key={donation.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="text-[15px] font-semibold tabular-nums text-ink">
                {formatRupiah(donation.amount, intl)}
              </span>
              <Link
                to={`/bencana/${donation.eventId}`}
                className="min-w-0 flex-1 truncate text-[13px] text-muted hover:text-ink"
              >
                {donation.eventTitle ?? t("common.locationUnknown")}
              </Link>
              {donation.isAnonymous ? <Badge tone="badge">{t("donate.anonymousDonor")}</Badge> : null}
              <Badge tone={donation.status === "paid" ? "pantau" : "simulated"}>
                {t(donation.status === "paid" ? "donate.paid" : "donate.waiting")}
              </Badge>
              <span className="text-[12px] text-subtle">
                {relativeTime(donation.paidAt ?? donation.createdAt, intl)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

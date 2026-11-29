import type { Route } from "./+types/distributor-profile";

import { fetchDistributor } from "~/features/distributors/api";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { AppShell } from "~/shared/layout/app-shell";
import { formatDate, formatNumber, formatRupiah, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("distributor.title")} — ${t("meta.eventTitleSuffix")}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  return { profile: await fetchDistributor(params.id) };
}

const LABEL_KEY = {
  organization: "event.labelOrganization",
  volunteer: "event.labelVolunteer",
  creator: "event.labelCreator",
} as const;

/**
 * Profil penanggung jawab (design.md §4.9).
 *
 * Empat angka di atas, lalu dua tab: posko yang dikelola dan bukti belanja.
 * Halaman ini bisa dibaca tamu — transparansi adalah inti produk, jadi tidak
 * masuk akal menyembunyikan bukti belanja di balik login.
 */
export default function DistributorProfile({ loaderData }: Route.ComponentProps) {
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { profile } = loaderData;
  const { distributor, totals, posko, receipts } = profile;

  const stats = [
    { label: t("distributor.handledEvents"), value: formatNumber(totals.handledEventCount, intl) },
    { label: t("distributor.totalDonated"), value: formatRupiah(totals.totalIn, intl) },
    { label: t("distributor.donorCount"), value: formatNumber(totals.donationCount, intl) },
    { label: t("distributor.receiptCount"), value: formatNumber(totals.receiptCount, intl) },
  ];

  return (
    <AppShell back>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div
            aria-hidden
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[22px] font-bold text-ink"
          >
            {distributor.displayName.slice(0, 1)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
                {distributor.displayName}
              </h1>
              {distributor.verified && <Badge tone="verified">{t("event.verified")}</Badge>}
            </div>
            <p className="mt-1 text-[14px] text-muted">
              {t(LABEL_KEY[distributor.label])}
              {distributor.homeCity ? ` · ${distributor.homeCity}` : ""}
            </p>
            {distributor.bio && (
              <p className="mt-3 max-w-[62ch] text-[14px] leading-relaxed text-muted">{distributor.bio}</p>
            )}
            {distributor.socialUrl && (
              <a
                href={distributor.socialUrl}
                rel="noreferrer noopener"
                target="_blank"
                className="mt-2 inline-block text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
              >
                {distributor.socialUrl.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
              <dt className="text-[12px] font-semibold text-subtle">{stat.label}</dt>
              <dd className="mt-1 text-[20px] font-bold tabular-nums text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold text-ink">{t("distributor.tabPosko")}</h2>
          {posko.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-6 text-[14px] text-muted">
              {t("distributor.poskoEmpty")}
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {posko.map((item) => {
                const pct =
                  item.totalNeeded > 0 ? Math.round((item.totalFulfilled / item.totalNeeded) * 100) : 0;
                return (
                  <li key={item.id}>
                    <a
                      href={`/posko/${item.id}`}
                      className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4 hover:border-line-strong"
                    >
                      <span className="text-[15px] font-semibold text-ink">{item.name}</span>
                      <span className="text-[13px] text-muted">{item.address ?? t("event.addressEmpty")}</span>
                      <span className="text-[13px] tabular-nums text-muted">
                        {t("event.headcount", { count: formatNumber(item.headcount, intl) })}
                        {item.capacity ? ` · ${t("event.capacity", { count: formatNumber(item.capacity, intl) })}` : ""}
                      </span>
                      <span className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-3">
                        <span
                          className="block h-full rounded-full bg-brand"
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </span>
                      <span className="text-[12px] text-subtle">
                        {pct}% · {item.openNeedCount} {t("poskoDetail.needsTitle").toLowerCase()}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold text-ink">{t("distributor.tabReceipts")}</h2>
          {receipts.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-6 text-[14px] text-muted">
              {t("distributor.receiptsEmpty")}
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {receipts.map((receipt) => (
                <li
                  key={receipt.id}
                  className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[15px] font-semibold text-ink">{receipt.itemName}</span>
                    <Badge tone={receipt.status === "confirmed" ? "pantau" : "simulated"}>
                      {receipt.status === "confirmed" ? t("distributor.receiptConfirmed") : t("distributor.receiptWaiting")}
                    </Badge>
                  </div>
                  <span className="text-[16px] font-semibold tabular-nums text-ink">
                    {formatRupiah(receipt.amount, intl)}
                  </span>
                  <span className="text-[13px] text-muted">
                    {receipt.merchant ?? "—"}
                    {receipt.purchasedAt ? ` · ${formatDate(receipt.purchasedAt, intl)}` : ""}
                  </span>
                  {receipt.note && <p className="text-[13px] text-subtle">{receipt.note}</p>}
                  {receipt.receiptUrl && (
                    <a
                      href={receipt.receiptUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
                    >
                      {t("funds.openReceipt")}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-[12px] text-subtle">
          {relativeTime(
            receipts[0]?.purchasedAt ?? new Date().toISOString(),
            intl,
          )}
        </p>
      </div>
    </AppShell>
  );
}

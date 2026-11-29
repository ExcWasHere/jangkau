import type { Route } from "./+types/posko-detail";

import { fetchPosko } from "~/features/distributors/api";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { AppShell } from "~/shared/layout/app-shell";
import { formatNumber, relativeTime } from "~/shared/lib/format";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("poskoDetail.title")} — ${t("meta.eventTitleSuffix")}` }];
}

/**
 * Detail posko (design.md §7 butir 6).
 *
 * Posko yang belum disurvei memang tidak bisa dibuka publik — API
 * mengembalikan 404, bukan posko kosong. Itu disengaja: daftar kebutuhan yang
 * belum diverifikasi penanggung jawab tidak boleh terlihat seperti komitmen.
 */
export async function loader({ params }: Route.LoaderArgs) {
  try {
    return { detail: await fetchPosko(params.id), missing: false };
  } catch {
    return { detail: null, missing: true };
  }
}

export default function PoskoDetail({ loaderData }: Route.ComponentProps) {
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { detail, missing } = loaderData;

  if (missing || !detail) {
    return (
      <AppShell>
        <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-[15px] font-semibold text-ink">{t("poskoDetail.notFound")}</p>
          <a
            href="/cari"
            className="mt-2 inline-block text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline"
          >
            {t("landing.allTitle")}
          </a>
        </div>
      </AppShell>
    );
  }

  const { posko, needs, stock } = detail;
  const totalNeeded = needs.reduce((sum, need) => sum + Number(need.quantity_needed), 0);
  const totalFulfilled = needs.reduce((sum, need) => sum + Number(need.quantity_fulfilled), 0);
  const pct = totalNeeded > 0 ? Math.round((totalFulfilled / totalNeeded) * 100) : 0;

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <a
            href={`/bencana/${posko.event_id}`}
            className="text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
          >
            {t("landing.allTitle")}
          </a>
          <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
            {posko.name}
          </h1>
          <p className="text-[14px] text-muted">{posko.address ?? t("event.addressEmpty")}</p>
          {posko.surveyed_at && (
            <p className="text-[12px] text-subtle">
              {t("poskoDetail.surveyedAt", { time: relativeTime(posko.surveyed_at, intl) })}
            </p>
          )}
        </header>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <dt className="text-[12px] font-semibold text-subtle">{t("poskoDetail.headcount")}</dt>
            <dd className="mt-1 text-[20px] font-bold tabular-nums text-ink">
              {formatNumber(posko.headcount, intl)}
            </dd>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <dt className="text-[12px] font-semibold text-subtle">{t("poskoDetail.capacity")}</dt>
            <dd className="mt-1 text-[20px] font-bold tabular-nums text-ink">
              {posko.capacity === null ? "—" : formatNumber(posko.capacity, intl)}
            </dd>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
            <dt className="text-[12px] font-semibold text-subtle">{t("poskoDetail.needsTitle")}</dt>
            <dd className="mt-1 text-[20px] font-bold tabular-nums text-ink">{pct}%</dd>
            <dd className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-3">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(pct, 100)}%` }} />
            </dd>
          </div>
        </dl>

        <section className="flex flex-col gap-3">
          <h2 className="text-[18px] font-semibold text-ink">{t("poskoDetail.needsTitle")}</h2>
          {needs.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-6 text-[14px] text-muted">
              {t("poskoDetail.empty")}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
              {needs.map((need) => {
                const needPct =
                  Number(need.quantity_needed) > 0
                    ? Math.round((Number(need.quantity_fulfilled) / Number(need.quantity_needed)) * 100)
                    : 0;
                return (
                  <li key={need.id} className="flex flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold text-ink">{need.item_name}</span>
                      <span className="text-[12px] font-semibold text-subtle">
                        {t("poskoDetail.priority", { n: need.priority })}
                      </span>
                    </div>
                    <span className="text-[13px] tabular-nums text-muted">
                      {t("poskoDetail.progress", {
                        fulfilled: formatNumber(Number(need.quantity_fulfilled), intl),
                        needed: formatNumber(Number(need.quantity_needed), intl),
                        unit: need.unit,
                      })}
                    </span>
                    <span className="h-1 w-full overflow-hidden rounded-full bg-surface-3">
                      <span
                        className={`block h-full rounded-full ${needPct >= 100 ? "bg-ok" : "bg-brand"}`}
                        style={{ width: `${Math.min(needPct, 100)}%` }}
                      />
                    </span>
                    {need.note && <p className="text-[13px] text-subtle">{need.note}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {stock.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-[18px] font-semibold text-ink">{t("poskoDetail.stockTitle")}</h2>
            <ul className="flex flex-col divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
              {stock.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[14px] text-ink">{item.item_name}</span>
                  <span className="text-[14px] tabular-nums text-muted">
                    {formatNumber(Number(item.quantity), intl)} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AppShell>
  );
}

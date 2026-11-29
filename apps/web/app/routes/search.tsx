import type { Route } from "./+types/search";

import { fetchFeed, type FeedItem } from "~/features/feed/api";
import { EventCard } from "~/features/feed/cards";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { AppShell } from "~/shared/layout/app-shell";
import { Chip } from "~/shared/ui/badge";
import { EventGridSkeleton } from "~/shared/ui/skeleton";
import { useCallback, useEffect, useState } from "react";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("search.title")} — ${t("meta.eventTitleSuffix")}` }];
}

/**
 * Pencarian / semua laporan, versi layar penuh (design.md §7 butir 11).
 *
 * Filter disimpan di query string sehingga bisa dibagikan dan tetap benar
 * setelah muat ulang. Pemuatan lanjutan memakai kursor yang sama dengan
 * bagian G landing, jadi tidak ada jalur data kedua yang perlu dirawat.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const rawSection = url.searchParams.get("section");
  const section =
    rawSection === "leaderboard" || rawSection === "pantau" || rawSection === "terbaru" ? rawSection : "all";

  const feed = await fetchFeed({ section, limit: 24 });
  return { section, items: feed.items, nextCursor: feed.nextCursor, thresholdLikes: feed.thresholdLikes };
}

export default function Search({ loaderData }: Route.ComponentProps) {
  const { t, locale } = useT();
  const { section, items: initialItems, nextCursor: initialCursor, thresholdLikes } = loaderData;

  const [items, setItems] = useState<FeedItem[]>(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setItems(initialItems);
    setCursor(initialCursor);
    setFailed(false);
  }, [initialItems, initialCursor]);

  const loadMore = useCallback(async () => {
    if (!cursor || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const next = await fetchFeed({
        section: section as "all" | "terbaru" | "leaderboard" | "pantau",
        limit: 24,
        cursor,
      });
      setItems((current) => [...current, ...next.items]);
      setCursor(next.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [cursor, loading, section]);

  const filters = [
    { value: "all", label: t("search.filterAll") },
    { value: "terbaru", label: t("landing.badgeTerbaru") },
    { value: "leaderboard", label: t("landing.badgeLeaderboard") },
    { value: "pantau", label: t("landing.badgePantau") },
  ];

  return (
    <AppShell back>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
            {t("search.title")}
          </h1>
          <p className="max-w-[62ch] text-[14px] text-muted">{t("search.intro")}</p>
        </header>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label={t("search.filterSection")}>
          {filters.map((filter) => (
            <a
              key={filter.value}
              href={filter.value === "all" ? "/cari" : `/cari?section=${filter.value}`}
              aria-current={section === filter.value ? "true" : undefined}
              className="shrink-0"
            >
              <Chip active={section === filter.value} tabIndex={-1}>
                {filter.label}
              </Chip>
            </a>
          ))}
          <span className="ml-auto hidden shrink-0 items-center text-[12px] text-subtle sm:flex">
            {thresholdLikes} {t("feed.supportLabel")}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-8 text-center">
            <p className="text-[15px] font-semibold text-ink">{t("search.empty")}</p>
            <a
              href="/cari"
              className="mt-2 inline-block text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline"
            >
              {t("search.clear")}
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <EventCard key={item.id} event={item} locale={INTL_LOCALE[locale]} />
            ))}
          </div>
        )}

        {loading && <EventGridSkeleton count={3} />}

        {failed && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-[14px] text-danger">{t("common.loadFailed")}</p>
            <button
              type="button"
              onClick={() => void loadMore()}
              className="text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline"
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {cursor && !loading && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              className="h-11 rounded-[var(--radius-md)] border border-line-strong px-5 text-[14px] font-semibold text-ink hover:bg-surface-2"
            >
              {t("search.loadMore")}
            </button>
          </div>
        )}

        {!cursor && items.length > 0 && (
          <p className="text-center text-[13px] text-subtle">{t("search.end")}</p>
        )}
      </div>
    </AppShell>
  );
}

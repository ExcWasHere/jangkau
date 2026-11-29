import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { fetchFeed, type FeedItem } from "~/features/feed/api";
import { EventCard } from "~/features/feed/cards";
import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { Chip } from "~/shared/ui/badge";
import { EventGridSkeleton } from "~/shared/ui/skeleton";
import { SectionHeading } from "./why";

const SECTIONS = [
  { value: "all", key: "landing.allFilterAll" },
  { value: "terbaru", key: "landing.navAll" },
  { value: "leaderboard", key: "landing.navBoard" },
  { value: "pantau", key: "landing.navMonitor" },
] as const;

/**
 * G. Semua laporan (design.md §4.3.G).
 *
 * Halaman pertama datang dari SSR; sisanya dimuat dengan kursor
 * `(last_activity_at, id)` lewat sentinel 600 px sebelum dasar. Filter mengubah
 * query string sehingga bisa dibagikan dan tetap benar setelah muat ulang —
 * karena itu chip berupa tautan, bukan state lokal.
 */
export function AllReportsSection({
  initialItems,
  initialCursor,
  section,
  thresholdLikes,
  locale = "id-ID",
}: {
  initialItems: FeedItem[];
  initialCursor: string | null;
  section: string;
  thresholdLikes: number;
  locale?: string;
}) {
  const { t } = useT();
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const sentinel = useRef<HTMLDivElement | null>(null);
  const { ref: inViewRef, inView } = useInView<HTMLDivElement>();

  // Muat ulang saat filter berubah (navigasi SSR menghasilkan prop baru).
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
        limit: 12,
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

  // Sentinel hanya memuat sekali per posisi; `inView` tetap true setelah
  // pemuatan selesai, jadi cursor baru yang memicu pemuatan berikutnya.
  useEffect(() => {
    if (inView && cursor && !loading) void loadMore();
  }, [inView, cursor, loading, loadMore]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 1200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section id="semua" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <SectionHeading title={t("landing.allTitle")} />

        <div className="sticky top-14 z-[var(--z-chips)] -mx-4 mb-6 bg-canvas/95 px-4 py-2 lg:top-16 lg:mx-0 lg:px-0">
          <div className="no-scrollbar flex gap-2 overflow-x-auto" role="radiogroup" aria-label={t("landing.allSectionLabel")}>
            {SECTIONS.map((item) => (
              <Link
                key={item.value}
                to={item.value === "all" ? "?section=all#semua" : `?section=${item.value}#semua`}
                aria-current={section === item.value ? "true" : undefined}
                className="shrink-0"
              >
                <Chip active={section === item.value} tabIndex={-1}>
                  {t(item.key)}
                </Chip>
              </Link>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-8 text-center">
            <p className="text-[15px] font-semibold text-ink">{t("landing.allEmpty")}</p>
            <Link
              to="?section=all#semua"
              className="mt-2 inline-block text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline"
            >
              {t("landing.allClearFilter")}
            </Link>
          </div>
        ) : (
          <div ref={inViewRef} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="reveal"
                data-in={inView}
                style={{ "--i": Math.min(index, 4) } as React.CSSProperties}
              >
                <EventCard event={item} locale={locale} />
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="mt-6">
            <EventGridSkeleton count={3} />
          </div>
        )}

        {failed && (
          <div className="mt-6 flex flex-col items-center gap-2">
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

        <div ref={sentinel} aria-hidden className="h-1" />

        {!cursor && !loading && items.length > 0 && (
          <p className="mt-8 text-center text-[13px] text-subtle">{t("landing.allEnd")}</p>
        )}

        <p aria-live="polite" className="sr-only">
          {loading ? t("landing.allLoading") : ""}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Link
            to={`/cari?section=${section}`}
            className="text-[14px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {t("landing.allFullPage")}
          </Link>
          <span className="text-[12px] text-subtle">
            {thresholdLikes} {t("feed.supportLabel")}
          </span>
        </div>
      </div>

      {showTop && (
        <a
          href="#atas"
          className="fixed bottom-20 right-4 z-[var(--z-chips)] flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink shadow-[var(--shadow-pop)] lg:bottom-6"
          aria-label={t("landing.allBackToTop")}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </a>
      )}
    </section>
  );
}

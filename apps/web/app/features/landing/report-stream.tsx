import { useEffect, useState } from "react";

import type { FeedItem } from "~/features/feed/api";
import { useT } from "~/i18n";
import { useLiteMode, useReducedMotion } from "~/shared/hooks/use-lite-mode";
import { formatNumber, formatRegion, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

const ROTATE_MS = 5000;

const SECTION_LABEL = {
  leaderboard: "landing.badgeLeaderboard",
  pantau: "landing.badgePantau",
  terbaru: "landing.badgeTerbaru",
} as const;

/**
 * Arus laporan (design.md §4.3.A) — momen yang diingat dari landing.
 *
 * Tiga kartu ringkas bergiliran, seperti ruang berita yang sedang menerima
 * kabar. Data diambil sekali saat SSR; pergantian hanya memutar ulang data yang
 * sudah ada, **tidak ada polling**.
 *
 * Berhenti saat mode hemat, `prefers-reduced-motion`, atau saat pengguna
 * menjeda. Tombol Jeda terlihat, bukan hanya muncul saat hover, karena pengguna
 * keyboard dan pembaca layar juga berhak menghentikan gerak.
 */
export function ReportStream({ items, locale = "id-ID" }: { items: FeedItem[]; locale?: string }) {
  const { t } = useT();
  const lite = useLiteMode();
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [offset, setOffset] = useState(0);

  const animate = !lite && !reduced && !paused && items.length > 1;

  useEffect(() => {
    if (!animate) return;
    const timer = window.setInterval(() => {
      setOffset((current) => (current + 1) % items.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [animate, items.length]);

  if (items.length === 0) {
    return (
      <div className="flex min-h-[240px] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-6">
        <p className="max-w-[24ch] text-center text-[14px] text-muted">{t("landing.heroStreamEmpty")}</p>
      </div>
    );
  }

  const visible = Array.from({ length: Math.min(3, items.length) }, (_, index) => ({
    item: items[(offset + index) % items.length],
    key: `${offset + index}`,
  }));

  return (
    <div className="relative">
      <ul className="flex flex-col gap-2" aria-live="off" aria-label={t("landing.heroStreamLabel")}>
        {visible.map(({ item, key }) => (
          <li
            key={key}
            className="rounded-[var(--radius-lg)] border border-line bg-surface p-3 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <Badge tone={item.section}>{t(SECTION_LABEL[item.section])}</Badge>
                  <span className="text-[11px] text-subtle">
                    {relativeTime(item.lastActivityAt, locale)}
                  </span>
                </div>
                <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">
                  {item.title}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  {formatRegion(item.region, t("common.locationUnknown"))}
                </p>
                <p className="mt-1 text-[12px] tabular-nums text-subtle">
                  {formatNumber(item.likeCount)} {t("feed.supportLabel")}
                </p>
              </div>
              {item.coverUrl ? (
                <img
                  src={item.coverUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-24 shrink-0 rounded-[var(--radius-sm)] object-cover"
                />
              ) : (
                <div aria-hidden className="h-16 w-24 shrink-0 rounded-[var(--radius-sm)] bg-surface-2" />
              )}
            </div>
          </li>
        ))}
      </ul>

      {items.length > 1 && (
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="mt-2 text-[12px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {paused ? t("landing.heroResume") : t("landing.heroPause")}
        </button>
      )}
    </div>
  );
}

import type { PantauItem } from "~/features/feed/api";
import { PantauCard } from "~/features/feed/cards";
import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { SectionHeading } from "./why";

/**
 * F. Pantau (design.md §4.3.F).
 *
 * Dukungan **tetap tampil** dan tidak pernah di bawah ambang — itu dijamin
 * constraint database, bukan oleh filter di sini. Menyaring di UI akan
 * menyembunyikan pelanggaran data alih-alih menunjukkannya.
 *
 * Pita merah 3 px di tepi kiri dan batang progres sudah ada di `PantauCard`.
 */
export function MonitorSection({ items, locale = "id-ID" }: { items: PantauItem[]; locale?: string }) {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section id="pantau" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading title={t("landing.monitorTitle")} sub={t("landing.monitorSub")} />
          <a
            href="/pantau"
            className="mb-8 text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline"
          >
            {t("feed.seeAll")}
          </a>
        </div>

        {items.length === 0 ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-8">
            <p className="text-[15px] font-semibold text-ink">{t("landing.monitorEmpty")}</p>
            <p className="mt-2 max-w-[52ch] text-[14px] text-muted">{t("landing.monitorEmptyHint")}</p>
          </div>
        ) : (
          <div
            ref={ref}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {items.map((item, index) => (
              <div
                key={item.id}
                className="reveal"
                data-in={inView}
                style={{ "--i": index } as React.CSSProperties}
              >
                <PantauCard item={item} locale={locale} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

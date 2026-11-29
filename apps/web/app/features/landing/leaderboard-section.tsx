import type { LeaderboardItem } from "~/features/feed/api";
import { PodiumCard } from "~/features/feed/cards";
import { useT } from "~/i18n";
import { useCountUp } from "~/shared/hooks/use-count-up";
import { useInView } from "~/shared/hooks/use-in-view";
import { useLiteMode, useReducedMotion } from "~/shared/hooks/use-lite-mode";
import { translateRegionName } from "~/i18n/event-copy";
import { localizeEvent } from "~/i18n/event-copy";
import { formatNumber, formatRegion } from "~/shared/lib/format";
import { Megamendung } from "~/shared/ui/megamendung";
import { SectionAction } from "./section-action";
import { SectionHeading } from "./why";

/** Angka dukungan yang menghitung naik sekali saat kartu masuk layar (§4.3.E). */
function CountedSupport({ value, enabled }: { value: number; enabled: boolean }) {
  const shown = useCountUp(value, { enabled });
  return <span className="tabular-nums">{formatNumber(shown)}</span>;
}

/** Plinth setinggi 96/136/72 px dengan angka peringkat — hanya di desktop. */
function Plinth({ rank, height }: { rank: number; height: string }) {
  const color =
    rank === 1 ? "text-rank-1 border-rank-1/50" : rank === 2 ? "text-rank-2 border-rank-2/50" : "text-rank-3 border-rank-3/50";

  return (
    <div
      aria-hidden
      className={`mt-3 hidden items-end justify-center rounded-b-[var(--radius-lg)] border border-t-0 border-line bg-surface ${color} lg:flex`}
      style={{ height }}
    >
      <span className="pb-3 text-[clamp(3rem,2rem+4vw,5rem)] font-extrabold leading-none tabular-nums">
        {rank}
      </span>
    </div>
  );
}

/**
 * E. Leaderboard (design.md §4.3.E).
 *
 * Peringkat datang dari `v_leaderboard`, bukan dihitung di klien: kalau dihitung
 * di sini, nomor berubah saat daftar dipotong.
 *
 * Animasi satu kali saat bagian masuk layar: plinth #3, #2, #1 naik berurutan,
 * kartu turun masuk, angka dukungan menghitung naik. Tidak ada gerak berulang,
 * dan semuanya mati pada reduced motion / mode hemat.
 */
export function LeaderboardSection({
  items,
  thresholdLikes,
  locale = "id-ID",
}: {
  items: LeaderboardItem[];
  thresholdLikes: number;
  locale?: string;
}) {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.35 });
  const lite = useLiteMode();
  const reduced = useReducedMotion();
  const animate = inView && !lite && !reduced;

  const top = items.slice(0, 3);
  const rest = items.slice(3, 10);

  /**
   * Urutan DOM mengikuti peringkat (#1 lebih dulu) supaya pembaca layar dan
   * tampilan ponsel mendapat urutan yang benar. Susunan visual #2 kiri, #1
   * tengah, #3 kanan dibuat dengan `order` di desktop saja.
   */
  const podium = top.filter((item): item is LeaderboardItem => Boolean(item));
  /** Kolom visual: #2 kiri, #1 tengah, #3 kanan. Urutan DOM tetap peringkat. */
  const columnStart = (rank: number) =>
    rank === 1 ? "sm:col-start-2" : rank === 2 ? "sm:col-start-1 sm:row-start-1" : "sm:col-start-3";

  return (
    <section id="leaderboard" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading title={t("landing.boardTitle")} />
          <SectionAction to="/leaderboard" className="mb-8">
            {t("landing.openLeaderboard")}
          </SectionAction>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface p-10 text-center">
            <p className="text-[15px] font-semibold text-ink">
              {t("landing.boardEmptyTitle", { n: thresholdLikes })}
            </p>
            <a href="#semua" className="text-[14px] font-semibold text-brand-text underline-offset-4 hover:underline">
              {t("landing.boardEmptyAction")}
            </a>
          </div>
        ) : (
          <div ref={ref}>
            {/*
              Satu grid untuk ketiga kolom dan dua baris: kartu di baris pertama
              (tinggi sama untuk semua, karena barisnya dibagi), plinth di baris
              kedua. Kalau tiap kolom punya grid sendiri, `1fr` dihitung terpisah
              dan kartu kembali berbeda tinggi — itu yang membuat podium terlihat
              rusak. Urutan DOM tetap #1, #2, #3; posisi visual diatur
              `col-start`, dan di ponsel plinth tidak dirender.
            */}
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-rows-[1fr_auto]">
              {podium.map((item) => (
                <li key={item.id} className="reveal contents" data-in={inView}>
                  <div
                    className={`relative flex ${columnStart(item.rank)}`}
                    style={{ "--i": item.rank === 1 ? 3 : item.rank === 2 ? 1 : 0 } as React.CSSProperties}
                  >
                    {item.rank === 1 && (
                      <Megamendung
                        opacity={0.06}
                        size={200}
                        className="pointer-events-none absolute inset-0 -z-10 rounded-[var(--radius-xl)]"
                      />
                    )}
                    <PodiumCard item={item} locale={locale} />
                  </div>
                  <div className={`${columnStart(item.rank)} lg:row-start-2`}>
                    <Plinth
                      rank={item.rank}
                      height={item.rank === 1 ? "136px" : item.rank === 2 ? "96px" : "72px"}
                    />
                  </div>
                  <span className="sr-only">
                    {t("landing.boardRankLabel", { rank: item.rank, likes: item.likeCount })}
                  </span>
                </li>
              ))}
            </ol>

            {rest.length > 0 && (
              <ol className="mt-6 flex flex-col divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-surface">
                {rest.map((item, index) => (
                  <li
                    key={item.id}
                    className="reveal"
                    data-in={inView}
                    style={{ "--i": index + 4 } as React.CSSProperties}
                  >
                    <a
                      href={`/bencana/${item.id}`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2"
                    >
                      <span className="w-6 shrink-0 text-[14px] font-bold tabular-nums text-subtle">
                        {item.rank}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-ink">
                          {localizeEvent({ id: item.id, title: item.title, summary: null }, locale).title}
                        </span>
                        <span className="block text-[12px] text-muted">
                          {formatRegion(item.region, t("common.locationUnknown"), (name) =>
                            translateRegionName(name, locale),
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] tabular-nums text-muted">
                        <CountedSupport value={item.likeCount} enabled={animate} /> {t("feed.supportLabel")}
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            )}

            {/* Slot kosong: mengajak, bukan sekadar bolong. */}
            {items.length < 3 && (
              <p className="mt-4 rounded-[var(--radius-lg)] border border-dashed border-line-strong p-4 text-center text-[13px] text-muted">
                {t("landing.boardSlotEmpty", { n: items.length + 1 })}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

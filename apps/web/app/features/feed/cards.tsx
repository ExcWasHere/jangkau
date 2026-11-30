/**
 * Kartu event (design.md §5.2) dan kartu podium (§5.7).
 *
 * Satu kartu dipakai di rak, grid, dan sidebar, jadi lebarnya mengikuti wadah
 * (container query) bukan lebar layar. Foto wajib 16:9; bila tidak ada, dipakai
 * bidang `--surface-2` bermotif dengan ikon jenis bencana — bukan kotak kosong.
 */
import { useState } from "react";
import { Link } from "react-router";

import type { FeedItem, LeaderboardItem, PantauItem } from "~/features/feed/api";
import { useT } from "~/i18n";
import { localizeEvent, translateRegionName } from "~/i18n/event-copy";
import { formatNumber, formatRegion, formatRupiah, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";
import { Megamendung } from "~/shared/ui/megamendung";

const SECTION_TONE = {
  leaderboard: "leaderboard",
  pantau: "pantau",
  terbaru: "terbaru",
} as const;

/** Lencana section mengikuti bahasa aktif, bukan teks tetap Indonesia. */
const SECTION_LABEL = {
  leaderboard: "landing.badgeLeaderboard",
  pantau: "landing.badgePantau",
  terbaru: "landing.badgeTerbaru",
} as const;

/** Ikon garis 24 px per jenis bencana, dipakai saat foto tidak tersedia. */
const DISASTER_ICON: Record<string, string> = {
  flood: "M3 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M3 19c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M12 3v6",
  flash_flood: "M3 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2M8 3l-2 6M14 3l-2 6M20 3l-2 6",
  landslide: "M3 20l6-10 4 5 3-4 5 9H3z",
  volcanic_eruption: "M6 20l6-12 6 12H6zM12 8V3M9 5l3 1 3-1",
  earthquake: "M3 12h3l2-5 3 10 2-7 2 2h4",
  tsunami: "M3 18c3 0 3-3 6-3s3 3 6 3 3-3 6-3M3 12c3 0 3-3 6-3s3 3 6 3 3-3 6-3",
  fire: "M12 3c3 4 5 6 5 9a5 5 0 11-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 1-5 1-8z",
  storm: "M3 8h11a3 3 0 100-3M3 14h13a3 3 0 110 3M8 20l2-4",
  drought: "M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
  other: "M12 8v5M12 16h.01M12 3a9 9 0 100 18 9 9 0 000-18z",
};

function DisasterIcon({ type }: { type: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-12 w-12 text-subtle"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={DISASTER_ICON[type] ?? DISASTER_ICON.other} />
    </svg>
  );
}

function Cover({
  url,
  title,
  disasterType,
  badges,
}: {
  url: string | null;
  title: string;
  disasterType: string;
  badges: React.ReactNode;
}) {
  /*
   * Foto bisa gagal dimuat — jaringan ponsel putus di tengah, CDN menolak,
   * berkas sudah dihapus. Tanpa cadangan, peramban menampilkan teks `alt`
   * panjang di dalam kotak 16:9 dan teks itu menabrak lencana di atasnya.
   * Jadi kegagalan ditangkap dan diganti bidang bermotif yang sama dengan
   * kasus "tidak ada foto".
   */
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(url) && !failed;

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-surface-2">
      {showPhoto ? (
        // Foto adalah bukti: tanpa filter, tanpa teks di atas wajah.
        <img
          src={url ?? undefined}
          alt={`Foto lokasi ${title}`}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Megamendung
          opacity={0.05}
          size={200}
          className="flex h-full w-full items-center justify-center"
        >
          <DisasterIcon type={disasterType} />
        </Megamendung>
      )}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <div className="flex flex-wrap gap-1.5">{badges}</div>
      </div>
      {showPhoto && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent"
        />
      )}
    </div>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5 text-[13px] text-muted">{children}</span>;
}

/** Baris dukungan: angka tabular supaya tidak bergoyang saat naik (§3.3). */
export function SupportRow({
  likeCount,
  postCount,
  poskoCount,
}: {
  likeCount: number;
  postCount: number;
  poskoCount: number;
}) {
  const { t } = useT();

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
      <span className="flex items-center gap-1.5">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-4 w-4 text-brand-text"
          fill="currentColor"
        >
          <path d="M12 20s-7-4.4-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.6-7 9-7 9z" />
        </svg>
        <strong className="font-semibold tabular-nums text-ink">{formatNumber(likeCount)}</strong>
        {t("feed.supportLabel")}
      </span>
      <span className="tabular-nums">
        {formatNumber(postCount)} {t("feed.reporterLabel")}
      </span>
      <span className="tabular-nums">
        {formatNumber(poskoCount)} {t("feed.poskoLabel")}
      </span>
    </div>
  );
}

/** Kartu feed biasa: dipakai di rak, grid, dan hasil pencarian. */
export function EventCard({ event, locale = "id-ID" }: { event: FeedItem; locale?: string }) {
  const { t } = useT();
  const copy = localizeEvent(event, locale);
  const region = formatRegion(event.region, "Lokasi tidak disebut", (name) =>
    translateRegionName(name, locale),
  );

  return (
    <article className="@container">
      <Link
        to={`/bencana/${event.id}`}
        className="group block overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface transition-colors hover:border-line-strong"
      >
        <Cover
          url={event.coverUrl}
          title={event.title}
          disasterType={event.disasterType}
          badges={
            <Badge tone={SECTION_TONE[event.section]} onPhoto>
              {t(SECTION_LABEL[event.section])}
            </Badge>
          }
        />
        <div className="p-4">
          <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-ink group-hover:text-brand-text">
            {copy.title}
          </h3>
          <div className="mt-2 flex flex-col gap-1">
            <Meta>
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 21s-7-6-7-11a7 7 0 1114 0c0 5-7 11-7 11z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              {region}
            </Meta>
            <Meta>
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {relativeTime(event.lastActivityAt, locale)}
            </Meta>
          </div>
          <SupportRow likeCount={event.likeCount} postCount={event.postCount} poskoCount={event.poskoCount} />
        </div>
      </Link>
    </article>
  );
}

/** Kartu podium: angka peringkat di plinth, garis tepi warna medali (§5.7). */
export function PodiumCard({
  item,
  locale = "id-ID",
}: {
  item: LeaderboardItem;
  locale?: string;
}) {
  const { t } = useT();
  const medal =
    item.rank === 1
      ? "border-rank-1/60"
      : item.rank === 2
        ? "border-rank-2/60"
        : item.rank === 3
          ? "border-rank-3/60"
          : "border-line";
  const rankColor =
    item.rank === 1 ? "text-rank-1" : item.rank === 2 ? "text-rank-2" : "text-rank-3";
  const copy = localizeEvent({ id: item.id, title: item.title, summary: null }, locale);
  const region = formatRegion(item.region, "Lokasi tidak disebut", (name) =>
    translateRegionName(name, locale),
  );

  return (
    /*
     * Tinggi kartu dikunci di podium (sm ke atas), bukan dibiarkan mengikuti
     * isi: judul satu baris dan dua baris akan menghasilkan kartu berbeda
     * tinggi, dan podium yang kartunya tidak sejajar terlihat seperti tata
     * letak yang rusak. Perbedaan tinggi antar kolom datang dari plinth (§5.7).
     *
     * Di ponsel kartu berdiri sendiri dalam satu kolom, jadi tinggi minimum
     * justru menyisakan rongga kosong setinggi ~130 px di bawah baris
     * dukungan. Di sana tinggi mengikuti isi.
     */
    <article
      className={`flex h-full flex-col overflow-hidden rounded-[var(--radius-xl)] border-2 bg-surface sm:min-h-[26rem] ${medal}`}
    >
      <Link to={`/bencana/${item.id}`} className="flex h-full flex-col">
        <Cover
          url={item.coverUrl}
          title={item.title}
          disasterType={item.disasterType}
          badges={
            <Badge tone="leaderboard" onPhoto>
              <span className={`mr-1 tabular-nums ${rankColor}`}>#{item.rank}</span>
              Leaderboard
            </Badge>
          }
        />
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 min-h-[2.6em] text-[16px] font-semibold leading-snug text-ink">
            {copy.title}
          </h3>
          <p className="mt-1 text-[13px] text-muted">{region}</p>
          <div className="mt-auto">
            <SupportRow likeCount={item.likeCount} postCount={item.postCount} poskoCount={item.poskoCount} />
          </div>
        </div>
      </Link>
    </article>
  );
}

/** Kartu Pantau: dukungan tetap tampil, ditambah dana dan progres kebutuhan. */
export function PantauCard({ item, locale = "id-ID" }: { item: PantauItem; locale?: string }) {
  const { t } = useT();
  const copy = localizeEvent({ id: item.id, title: item.title, summary: null }, locale);
  const region = formatRegion(item.region, "Lokasi tidak disebut", (name) =>
    translateRegionName(name, locale),
  );

  return (
    <article className="@container relative overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
      {/* Pita merah 3 px: penanda "sudah ditangani", bukan merah aksi. */}
      <div aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-brand" />
      <Link to={`/bencana/${item.id}`} className="block pl-[3px]">
        <Cover
          url={item.coverUrl}
          title={item.title}
          disasterType={item.disasterType}
          badges={
            <>
              <Badge tone="pantau" onPhoto>
                {t("landing.badgePantau")}
              </Badge>
              {item.reachedLeaderboardAt && (
                <Badge tone="reached" onPhoto>
                  {t("landing.badgeReached")}
                </Badge>
              )}
            </>
          }
        />
        <div className="p-4">
          <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug text-ink">{copy.title}</h3>
          <p className="mt-1 text-[13px] text-muted">{region}</p>
          <SupportRow likeCount={item.likeCount} postCount={item.postCount} poskoCount={item.poskoCount} />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone="pic">{t("feed.hasPic", { count: item.picCount })}</Badge>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-semibold tabular-nums text-ink">
              {formatRupiah(item.totalDonated, locale)}
            </span>
            <span className="text-[12px] text-subtle">
              {t("feed.donorLabel", { count: formatNumber(item.donorCount) })}
            </span>
          </div>

          <div className="mt-2">
            <div
              className="h-1 w-full overflow-hidden rounded-full bg-surface-3"
              role="progressbar"
              aria-valuenow={item.needsFulfilledPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("feed.needsProgressLabel")}
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-[var(--t-slow)]"
                style={{ width: `${Math.min(item.needsFulfilledPct, 100)}%` }}
              />
            </div>
            <p className="mt-1 text-[12px] text-subtle">
              {t("feed.needsFulfilled", { pct: item.needsFulfilledPct })}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}

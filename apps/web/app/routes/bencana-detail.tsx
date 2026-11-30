import { useEffect, useState } from "react";
import { data, useLoaderData } from "react-router";
import type { Route } from "./+types/bencana-detail";

import type { EventDetail } from "~/features/feed/api";
import type { RecentDonation } from "~/features/donate/api";
import { fetchRecentDonations } from "~/features/donate/api";
import { useAuthState } from "~/features/auth/session";
import { ApplyPanel, PoskoEditor } from "~/features/event/apply-panel";
import { LocationMap } from "~/features/event/location-map";
import { ReportContentButton } from "~/features/moderation/report-button";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { localizeEvent, translateRegionName } from "~/i18n/event-copy";
import { AppShell } from "~/shared/layout/app-shell";
import { ApiError, apiFetch } from "~/shared/api/client";
import { useInView } from "~/shared/hooks/use-in-view";
import { formatNumber, formatRegion, formatRupiah, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";
import { Megamendung } from "~/shared/ui/megamendung";
import { useSignInGate } from "~/shared/ui/sign-in-gate";
import { useToast } from "~/shared/ui/toast";

export function meta({ data, matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  const title = data?.detail.event.title ?? t("feed.terbaruTitle");
  return [{ title: `${title} — ${t("meta.eventTitleSuffix")}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const id = params.id;
  if (!id) throw data("Berita bencana tidak ditemukan", { status: 404 });

  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787/api/v1"}/events/${id}`,
  );

  if (response.status === 404) throw data("Berita bencana tidak ditemukan", { status: 404 });
  if (!response.ok) throw data("Gagal memuat berita bencana", { status: 502 });

  return { detail: (await response.json()) as EventDetail };
}

const LABEL_KEY = {
  organization: "event.labelOrganization",
  volunteer: "event.labelVolunteer",
  creator: "event.labelCreator",
} as const;

/** Judul blok konten: satu gaya untuk semua bagian, supaya halaman tidak berisik. */
function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="scroll-mt-24 text-[20px] font-semibold tracking-[-0.01em] text-ink"
    >
      {children}
    </h2>
  );
}

/** Kotak kosong yang mengajak, bukan sekadar bolong. */
function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-surface/40 px-5 py-6 text-[14px] leading-relaxed text-muted">
      {children}
    </p>
  );
}

export default function EventDetailPage() {
  const loaded = useLoaderData<typeof loader>();
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { token, ready } = useAuthState();
  const toast = useToast();
  const gate = useSignInGate();

  const [detail, setDetail] = useState<EventDetail>(loaded.detail);
  const { event } = detail;
  const [like, setLike] = useState({ count: event.likeCount, mine: detail.likedByMe });
  const [recentDonations, setRecentDonations] = useState<RecentDonation[]>([]);
  // Sampul yang gagal dimuat menyisakan pita kosong setinggi 46 svh; lebih baik
  // diganti bidang bermotif yang jelas "tidak ada foto" daripada ruang hampa.
  const [coverFailed, setCoverFailed] = useState(false);
  const { ref: contentRef, inView } = useInView<HTMLDivElement>({ threshold: 0.05 });

  useEffect(() => {
    let active = true;
    fetchRecentDonations(event.id)
      .then((result) => {
        if (active) setRecentDonations(result.items);
      })
      .catch(() => {
        // Daftar donasi pelengkap; kegagalan tidak boleh menggagalkan halaman.
      });
    return () => {
      active = false;
    };
  }, [event.id]);

  async function refresh() {
    const fresh = await apiFetch<EventDetail>(`/events/${event.id}`, { token });
    setDetail(fresh);
    setLike({ count: fresh.event.likeCount, mine: fresh.likedByMe });
  }

  const copy = localizeEvent(event, intl);
  const region = formatRegion(event.region, t("common.locationUnknown"), (name) =>
    translateRegionName(name, intl),
  );

  // Loader berjalan tanpa token, jadi status dukungan pemilik sesi diambil
  // sekali di klien setelah hidrasi.
  useEffect(() => {
    if (!ready || !token) return;
    let active = true;

    apiFetch<EventDetail>(`/events/${event.id}`, { token })
      .then((fresh) => {
        if (!active) return;
        setLike({ count: fresh.event.likeCount, mine: fresh.likedByMe });
      })
      .catch(() => {
        // Status dukungan gagal dimuat bukan alasan menggagalkan halaman.
      });

    return () => {
      active = false;
    };
  }, [event.id, ready, token]);

  async function toggleLike() {
    if (!gate.require(token, t("gate.support"))) return;

    try {
      const result = await apiFetch<{ likeCount: number; likedByMe: boolean; likesLocked: boolean }>(
        `/events/${event.id}/like`,
        { method: like.mine ? "DELETE" : "POST", token },
      );
      setLike({ count: result.likeCount, mine: result.likedByMe });
    } catch (cause) {
      // Aturan v1.1: dukungan tidak bisa ditarik setelah berita punya
      // penanggung jawab. Pesannya sudah berisi angka ambang dari server.
      toast.push(cause instanceof ApiError ? cause.message : t("common.loadFailed"), "error");
    }
  }

  const likesLocked = detail.event.likesLocked;
  const totalRaised = detail.personInCharge.reduce((sum, pic) => sum + Number(pic.totalIn), 0);
  const totalDonors = detail.personInCharge.reduce((sum, pic) => sum + pic.donationCount, 0);

  return (
    <AppShell fullBleed back>
      {gate.dialog}

      <article className="pb-16">
        {/* ---------------------------------------------------------- sampul */}
        <header className="relative isolate">
          <div className="relative h-[46svh] min-h-[320px] w-full overflow-hidden sm:h-[56svh]">
            {event.coverUrl && !coverFailed ? (
              <img
                src={event.coverUrl}
                alt={t("feed.photoAlt", { title: copy.title })}
                className="h-full w-full object-cover"
                fetchPriority="high"
                onError={() => setCoverFailed(true)}
              />
            ) : (
              <Megamendung opacity={0.06} size={320} className="h-full w-full">
                <span />
              </Megamendung>
            )}
            {/*
              Gradien hanya di bagian bawah. Sebelumnya lapisan `via-canvas/55`
              menutupi seluruh foto, dan sampulnya terlihat seperti gambar yang
              gagal dimuat — padahal foto adalah bukti, ia harus jelas.
            */}
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-canvas to-transparent"
            />
          </div>

          {/*
            Judul diletakkan di bawah sampul, bukan ditumpuk di atasnya. Versi
            sebelumnya menariknya ke dalam foto, dan judul putih di atas langit
            terang tidak pernah mencapai kontras minimum — terlihat terpotong.
            Gradien di dasar sampul tetap ada supaya peralihannya menyatu.
          */}
          <div className="mx-auto w-full max-w-[var(--w-content)] px-4 pt-8 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={event.section}>{t(`landing.badge${SECTION_SUFFIX[event.section]}`)}</Badge>
              {event.hasPersonInCharge ? (
                <Badge tone="pic">{t("feed.hasPic", { count: event.picCount })}</Badge>
              ) : (
                <Badge tone="noPic">{t("feed.noPic")}</Badge>
              )}
              {event.reachedLeaderboardAt && event.section === "pantau" ? (
                <Badge tone="reached">{t("landing.badgeReached")}</Badge>
              ) : null}
            </div>

            <h1 className="mt-3 max-w-[24ch] text-[clamp(2rem,1.3rem+3.2vw,3.5rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink">
              {copy.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] text-muted">
              <span className="flex items-center gap-1.5">
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 21s-7-6-7-11a7 7 0 1114 0c0 5-7 11-7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {region}
              </span>
              <span className="flex items-center gap-1.5">
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                {t("event.reportedAt", { time: relativeTime(event.firstReportedAt, intl) })}
              </span>
            </div>
          </div>
        </header>

        {/* ------------------------------------------------------- isi + sisi */}
        <div className="mx-auto mt-10 grid w-full max-w-[var(--w-content)] gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14 lg:px-8">
          <div ref={contentRef} className="flex min-w-0 flex-col gap-10">
            {copy.summary ? (
              <p className="reveal max-w-[68ch] text-[16px] leading-relaxed text-ink/90" data-in={inView}>
                {copy.summary}
              </p>
            ) : null}

            {/* --------------------------------------------------- pengunggah */}
            <section aria-labelledby="pengunggah" className="reveal" data-in={inView}>
              <SectionTitle id="pengunggah">{t("event.reportersTitle")}</SectionTitle>
              <ul className="mt-3 flex flex-wrap gap-2">
                {event.uploaders.map((uploader) => (
                  <li
                    key={uploader.id}
                    className="flex items-center gap-2 rounded-full border border-line bg-surface/60 py-1 pl-1 pr-3 text-[13px] text-muted transition-colors hover:border-line-strong"
                  >
                    <span
                      aria-hidden
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-3 text-[12px] font-bold text-ink"
                    >
                      {uploader.name.slice(0, 1)}
                    </span>
                    {t("event.uploaderLine", { name: uploader.name, count: uploader.post_count })}
                  </li>
                ))}
              </ul>
            </section>

            {/* ------------------------------------------- penanggung jawab */}
            <section aria-labelledby="penanggung-jawab">
              <div className="flex flex-wrap items-center gap-3">
                <SectionTitle id="penanggung-jawab">{t("event.picTitle")}</SectionTitle>
                <ApplyPanel detail={detail} token={token} onChanged={() => void refresh()} />
              </div>

              {detail.personInCharge.length === 0 ? (
                <div className="mt-3">
                  <EmptyNote>{t("event.picEmpty")}</EmptyNote>
                </div>
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {detail.personInCharge.map((pic, index) => (
                    <li
                      key={pic.assignmentId}
                      className="reveal group relative overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_40px_-28px_rgb(0_0_0/0.9)]"
                      data-in={inView}
                      style={{ "--i": index } as React.CSSProperties}
                    >
                      <span
                        aria-hidden
                        className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100"
                      />
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[15px] font-bold text-ink"
                        >
                          {pic.displayName.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[15px] font-semibold text-ink">{pic.displayName}</span>
                            {pic.verified ? <Badge tone="verified">{t("event.verified")}</Badge> : null}
                          </div>
                          <p className="text-[12px] text-subtle">{t(LABEL_KEY[pic.label] ?? "event.labelVolunteer")}</p>
                        </div>
                      </div>

                      {pic.bio ? (
                        <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-muted">{pic.bio}</p>
                      ) : null}

                      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[13px]">
                        <div>
                          <dt className="text-subtle">{t("event.raised")}</dt>
                          <dd className="font-semibold tabular-nums text-ink">
                            {Number(pic.totalIn) > 0 ? formatRupiah(Number(pic.totalIn), intl) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-subtle">{t("event.disbursed")}</dt>
                          <dd className="font-semibold tabular-nums text-ink">
                            {Number(pic.totalOut) > 0 ? formatRupiah(Number(pic.totalOut), intl) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-subtle">{t("event.donorCount")}</dt>
                          <dd className="font-semibold tabular-nums text-ink">{formatNumber(pic.donationCount, intl)}</dd>
                        </div>
                        <div>
                          <dt className="text-subtle">{t("event.poskoCount")}</dt>
                          <dd className="font-semibold tabular-nums text-ink">{formatNumber(pic.poskoCount, intl)}</dd>
                        </div>
                      </dl>

                      <a
                        href={`/penyalur/${pic.distributorId}`}
                        className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
                      >
                        {t("detail.viewProfile")}
                        <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h13M13 6l6 6-6 6" />
                        </svg>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* -------------------------------------------------------- posko */}
            <section aria-labelledby="posko">
              <div className="flex flex-wrap items-center gap-3">
                <SectionTitle id="posko">{t("event.poskoTitle")}</SectionTitle>
                <PoskoEditor
                  eventId={event.id}
                  canManage={
                    detail.viewer?.isAdmin === true ||
                    detail.personInCharge.some((pic) => pic.distributorId === detail.viewer?.profileId) ||
                    detail.event.uploaders.some((uploader) => uploader.id === detail.viewer?.profileId)
                  }
                  token={token}
                  onCreated={() => void refresh()}
                />
              </div>

              {detail.posko.length === 0 ? (
                <div className="mt-3">
                  <EmptyNote>{t("event.poskoEmpty")}</EmptyNote>
                </div>
              ) : (
                <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {detail.posko.map((posko, index) => (
                    <li
                      key={posko.id}
                      className="reveal"
                      data-in={inView}
                      style={{ "--i": index } as React.CSSProperties}
                    >
                      <a
                        href={`/posko/${posko.id}`}
                        className="group flex h-full flex-col gap-1 rounded-[var(--radius-lg)] border border-line bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_40px_-28px_rgb(0_0_0/0.9)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[15px] font-semibold text-ink">{posko.name}</span>
                          <svg
                            aria-hidden
                            viewBox="0 0 24 24"
                            className="h-4 w-4 shrink-0 text-subtle transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-brand-text"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M5 12h13M13 6l6 6-6 6" />
                          </svg>
                        </div>
                        <span className="text-[13px] text-muted">{posko.address ?? t("event.addressEmpty")}</span>
                        <span className="mt-2 text-[13px] font-semibold tabular-nums text-ink">
                          {t("event.headcount", { count: formatNumber(posko.headcount, intl) })}
                        </span>
                        {posko.capacity ? (
                          <span className="text-[13px] tabular-nums text-muted">
                            {t("event.capacity", { count: formatNumber(posko.capacity, intl) })}
                          </span>
                        ) : null}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* ------------------------------------------------ donasi terbaru */}
            {detail.personInCharge.length > 0 ? (
              <section aria-labelledby="donasi-terbaru">
                <SectionTitle id="donasi-terbaru">{t("donate.recentTitle")}</SectionTitle>

                {recentDonations.length === 0 ? (
                  <div className="mt-3">
                    <EmptyNote>{t("donate.recentEmpty")}</EmptyNote>
                  </div>
                ) : (
                  <ul className="mt-4 flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
                    {recentDonations.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-baseline gap-2 px-5 py-3 text-[13px] transition-colors hover:bg-surface-2/60"
                      >
                        <span className="font-semibold tabular-nums text-ink">
                          {formatRupiah(item.amount, intl)}
                        </span>
                        <span className="text-muted">{item.donorName ?? t("donate.anonymousDonor")}</span>
                        <span className="ml-auto text-[12px] text-subtle">
                          {item.paidAt ? relativeTime(item.paidAt, intl) : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}
          </div>

          {/* ------------------------------------------------------------ sisi */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-28 lg:self-start">
            {/* Peta lokasi bencana: koordinat asli dari PostGIS, bukan alamat
                yang diketik ulang. */}
            <LocationMap
              lat={event.location.lat}
              lng={event.location.lng}
              label={copy.title}
              zoom={13}
              className="h-[220px] w-full"
            />

            <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              <div>
                <p className="text-[12px] font-semibold text-subtle">{t("event.totalRaised")}</p>
                <p className="mt-1 text-[26px] font-bold tabular-nums leading-none text-ink">
                  {formatRupiah(totalRaised, intl)}
                </p>
                <p className="mt-1 text-[13px] text-muted">
                  {t("event.donorCountTotal", { count: formatNumber(totalDonors, intl) })}
                </p>
              </div>

              {likesLocked ? (
                <span className="flex h-11 items-center justify-center rounded-[var(--radius-md)] border border-ok/40 bg-ok-soft text-[14px] font-semibold text-ok">
                  {t("event.supported")} · <span className="ml-1 tabular-nums">{formatNumber(like.count, intl)}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void toggleLike()}
                  aria-pressed={like.mine}
                  className={`flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border text-[14px] font-semibold transition-colors ${
                    like.mine
                      ? "border-brand bg-brand-soft text-brand-text"
                      : "border-line-strong text-ink hover:border-brand hover:text-brand-text"
                  }`}
                >
                  <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                    <path d="M12 20s-7-4.4-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.6-7 9-7 9z" />
                  </svg>
                  {like.mine ? t("event.supported") : t("event.support")}
                  <span className="tabular-nums">{formatNumber(like.count, intl)}</span>
                </button>
              )}

              {detail.personInCharge.length > 0 ? (
                <a
                  href={`/bencana/${event.id}/donasi`}
                  className="group flex h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong"
                >
                  {t("donate.donateButton")}
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="h-4 w-4 transition-transform duration-[var(--t-fast)] group-hover:translate-x-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M5 12h13M13 6l6 6-6 6" />
                  </svg>
                </a>
              ) : null}

              <div className="flex items-center justify-between gap-2 border-t border-line pt-3 text-[12px] text-subtle">
                <span className="tabular-nums">
                  {formatNumber(event.postCount, intl)} {t("feed.reporterLabel")} ·{" "}
                  {formatNumber(event.poskoCount, intl)} {t("feed.poskoLabel")}
                </span>
              </div>

              <div className="border-t border-line pt-3">
                <ReportContentButton eventId={event.id} token={token} />
              </div>
            </div>
          </aside>
        </div>
      </article>
    </AppShell>
  );
}

const SECTION_SUFFIX = {
  leaderboard: "Leaderboard",
  pantau: "Pantau",
  terbaru: "Terbaru",
} as const;

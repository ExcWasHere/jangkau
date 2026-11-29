import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import type { Route } from "./+types/donasi-detail";

import { useAuthState } from "~/features/auth/session";
import { formatRupiah } from "~/features/feed/api";
import type { EventDetail } from "~/features/feed/api";
import type { Donation } from "~/features/donate/api";
import { fetchDonation, remainingTime, simulatePaid } from "~/features/donate/api";
import { QrPanel, SimulatePayButton, ThankYouFlow } from "~/features/donate/components";
import { rememberPendingClaim } from "~/features/donate/pending-claim";
import { translatorFromMatches, useT } from "~/i18n";
import { AppShell } from "~/shared/layout/app-shell";
import { Skeleton } from "~/shared/ui/skeleton";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("donate.title")} — ${t("meta.eventTitleSuffix")}` }];
}

const POLL_MS = 2000;

export default function DonationPage() {
  const { t, locale } = useT();
  const { token, ready } = useAuthState();
  const navigate = useNavigate();
  const { id: donationId } = useParams();
  const [searchParams] = useSearchParams();
  // Donatur tamu membawa token klaim di URL; donatur login tidak perlu.
  const claimTokenFromUrl = searchParams.get("claim");

  const [donation, setDonation] = useState<Donation | null>(null);
  const [provider, setProvider] = useState<"mock" | "midtrans">("mock");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showThanks, setShowThanks] = useState(false);
  const [picName, setPicName] = useState("");
  const [eventTitle, setEventTitle] = useState("");

  const load = useCallback(async () => {
    if (!donationId) {
      setError(t("common.notFoundDetail"));
      setLoading(false);
      return;
    }

    try {
      const result = await fetchDonation(donationId, {
        token,
        claimToken: claimTokenFromUrl,
      });
      setDonation(result.donation);
      setProvider(result.provider);
      setError(null);
    } catch {
      setError(t("common.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [donationId, token, claimTokenFromUrl, t]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  // Detail event memberi nama penanggung jawab dan judul untuk ucapan terima kasih.
  useEffect(() => {
    if (!donation) return;
    let active = true;

    fetch(
      `${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787/api/v1"}/events/${donation.eventId}`,
    )
      .then((response) => (response.ok ? (response.json() as Promise<EventDetail>) : null))
      .then((body) => {
        if (!active || !body) return;
        const pic = body.personInCharge.find(
          (item) => item.assignmentId === donation.picAssignmentId,
        );
        setPicName(pic?.displayName ?? "");
        setEventTitle(body.event.title);
      })
      .catch(() => {
        // Nama hanya untuk tampilan; kegagalan di sini tidak memblokir halaman.
      });

    return () => {
      active = false;
    };
  }, [donation]);

  // Polling status: QRIS dikonfirmasi di luar aplikasi, jadi status tidak
  // pernah datang sendiri tanpa permintaan berkala.
  useEffect(() => {
    if (!donation || donation.status !== "pending") return;

    const timer = setInterval(async () => {
      try {
        const result = await fetchDonation(donation.id, {
          token,
          claimToken: donation.claimToken,
        });
        setDonation(result.donation);
      } catch {
        // Jaringan putus sesaat bukan alasan menampilkan galat.
      }
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [donation, token]);

  // Begitu lunas: simpan penanda klaim untuk donatur tamu, lalu tampilkan modal.
  useEffect(() => {
    if (!donation || donation.status !== "paid") return;

    if (!token) {
      rememberPendingClaim({ donationId: donation.id, claimToken: donation.claimToken });
    }
    setShowThanks(true);
  }, [donation, token]);

  if (loading) {
    return (
      <AppShell back>
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    );
  }

  if (error || !donation) {
    return (
      <AppShell back>
        <p className="rounded-xl border border-line bg-surface px-5 py-6 text-[14px]">
          {error ?? t("common.notFoundDetail")}{" "}
          <Link to="/" className="font-semibold text-brand-text underline">
            {t("common.backToHome")}
          </Link>
        </p>
      </AppShell>
    );
  }

  const isPaid = donation.status === "paid";

  return (
    <AppShell back>
      <div className="mx-auto grid w-full max-w-[var(--w-content)] gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <div className="flex min-w-0 flex-col gap-5">
          <header className="flex flex-col gap-2">
            <Link
              to={`/bencana/${donation.eventId}`}
              className="text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
            >
              {eventTitle || t("donate.title")}
            </Link>
            <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
              {isPaid ? t("donate.paid") : t("donate.payTitle")}
            </h1>
          </header>

          {isPaid ? (
            <div className="rise rounded-[var(--radius-xl)] border border-ok/40 bg-ok-soft p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ok text-[var(--color-canvas)]">
                  <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                </span>
                <p className="text-[16px] font-semibold text-ok">{t("donate.paid")}</p>
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
                <dt className="text-muted">{t("donate.orderId")}</dt>
                <dd className="font-mono tabular-nums text-ink">{donation.orderId}</dd>
                <dt className="text-muted">{t("donate.status")}</dt>
                <dd className="font-semibold text-ok">{t("donate.paid")}</dd>
              </dl>
            </div>
          ) : remainingTime(donation.expiresAt) === null ? (
            <div className="rounded-[var(--radius-xl)] border border-danger/40 bg-danger-soft p-6">
              <p className="text-[15px] font-semibold text-danger">{t("donate.expired")}</p>
              <button
                type="button"
                onClick={() => navigate(`/bencana/${donation.eventId}/donasi`)}
                className="mt-4 flex h-11 items-center rounded-[var(--radius-md)] bg-brand px-5 text-[14px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong"
              >
                {t("donate.newQr")}
              </button>
            </div>
          ) : (
            <QrPanel donation={donation} onExpired={() => void load()} />
          )}

          {!isPaid && provider === "mock" ? (
            <SimulatePayButton donation={donation} onPaid={setDonation} />
          ) : null}
        </div>

        {/* -------------------------------------------------------- ringkasan */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
            <h2 className="text-[13px] font-semibold text-subtle">{t("donate.summary")}</h2>

            <div>
              <p className="text-[12px] text-subtle">{t("donate.summaryAmount")}</p>
              <p className="mt-0.5 text-[28px] font-bold leading-none tabular-nums text-ink">
                {formatRupiah(donation.amount, locale)}
              </p>
            </div>

            {picName ? (
              <div className="border-t border-line pt-3">
                <p className="text-[12px] text-subtle">{t("donate.summaryTo")}</p>
                <p className="mt-0.5 text-[15px] font-semibold text-ink">{picName}</p>
              </div>
            ) : null}

            <div className="border-t border-line pt-3">
              <p className="text-[12px] text-subtle">{t("donate.method")}</p>
              <p className="mt-0.5 text-[14px] font-semibold text-ink">
                QRIS{provider === "mock" ? ` · ${t("donate.simulated")}` : ""}
              </p>
            </div>

            {isPaid ? (
              <Link
                to={`/bencana/${donation.eventId}`}
                className="group flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong text-[14px] font-semibold text-ink transition-colors hover:border-brand hover:text-brand-text"
              >
                {t("donate.seeDistribution")}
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
              </Link>
            ) : (
              <p className="text-[12px] leading-relaxed text-subtle">{t("donate.summaryNote")}</p>
            )}
          </div>
        </aside>
      </div>

      {isPaid && showThanks ? (
        <ThankYouFlow
          donation={donation}
          picName={picName || "—"}
          eventTitle={eventTitle}
          provider={provider}
          hasSession={Boolean(token)}
          onClose={() => {
            setShowThanks(false);
            if (!token) navigate(`/bencana/${donation.eventId}`);
          }}
        />
      ) : null}
    </AppShell>
  );
}

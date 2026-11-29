import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useT } from "~/i18n";
import { formatRupiah } from "~/shared/lib/format";
import type { Donation } from "./api";
import { remainingTime, simulatePaid } from "./api";

/**
 * Modal ucapan terima kasih, lalu penawaran masuk untuk donatur tamu.
 *
 * Urutannya disengaja (design.md §6): pengguna harus membaca ucapan terima
 * kasih lebih dulu, baru ditawari membuat akun. Menggabungkan keduanya membuat
 * momen itu terasa seperti formulir.
 */
export function ThankYouFlow({
  donation,
  picName,
  eventTitle,
  provider,
  hasSession,
  onClose,
}: {
  donation: Donation;
  picName: string;
  eventTitle: string;
  provider: "mock" | "midtrans";
  hasSession: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useT();

  const [stage, setStage] = useState<"thanks" | "offer">("thanks");
  const [canDismiss, setCanDismiss] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Klik latar tidak langsung menutup: pengguna baru saja memindai QR dan bisa
  // tidak sengaja menyentuh layar.
  useEffect(() => {
    const timer = setTimeout(() => setCanDismiss(true), 1200);
    closeRef.current?.focus();
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && canDismiss) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [canDismiss, onClose]);

  return (
    <div
      className="fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      onClick={() => {
        if (canDismiss && stage === "thanks") {
          if (hasSession) onClose();
          else setStage("offer");
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="thanks-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-t-xl border border-line bg-surface p-6 shadow-2xl sm:rounded-xl"
      >
        {stage === "thanks" ? (
          <>
            <div className="flex flex-col items-center gap-2 text-center">
              <span
                aria-hidden
                className="flex h-14 w-14 items-center justify-center rounded-full bg-ok/15 text-[26px] text-ok"
              >
                ✓
              </span>
              <h2 id="thanks-title" className="text-[20px] font-bold">
                {t("donate.thanksTitle")}
              </h2>
              <p className="text-[14px] text-muted">
                {t("donate.thanksBody", {
                  amount: formatRupiah(donation.amount, locale),
                  pic: picName,
                })}
              </p>
              <p className="text-[12px] text-subtle">{eventTitle}</p>
            </div>

            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-lg border border-line bg-canvas p-3 text-[12px]">
              <dt className="text-muted">{t("donate.orderId")}</dt>
              <dd className="font-mono">{donation.orderId}</dd>
              <dt className="text-muted">{t("donate.method")}</dt>
              <dd>QRIS{provider === "mock" ? " · simulasi" : ""}</dd>
              <dt className="text-muted">{t("donate.status")}</dt>
              <dd className="text-ok">{t("donate.paid")}</dd>
            </dl>

            <div className="mt-5 flex flex-col gap-2">
              <Link
                to={`/bencana/${donation.eventId}`}
                className="rounded-lg bg-brand px-4 py-2.5 text-center text-[14px] font-semibold text-white"
              >
                {t("donate.seeDistribution")}
              </Link>
              <button
                ref={closeRef}
                type="button"
                disabled={!canDismiss}
                onClick={() => (hasSession ? onClose() : setStage("offer"))}
                className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-semibold disabled:opacity-50"
              >
                {t("donate.close")}
              </button>
            </div>
          </>
        ) : stage === "offer" ? (
          <>
            <h2 id="thanks-title" className="text-[18px] font-bold">
              {t("donate.saveTitle")}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t("donate.saveBody")}</p>

            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/masuk"
                className="rounded-lg bg-brand px-4 py-2.5 text-center text-[14px] font-semibold text-white"
              >
                {t("donate.saveEmail")}
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-line px-4 py-2.5 text-[14px] font-semibold"
              >
                {t("donate.saveLater")}
              </button>
            </div>

            <p className="mt-3 text-[12px] text-subtle">{t("donate.saveNote")}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Tombol simulasi lunas. Hanya dirender saat provider mock.
 *
 * Tanpa kotak penjelas: teks "Midtrans belum dikonfigurasi" sudah disebut di
 * ringkasan pembayaran, dan mengulanginya di kotak kuning besar membuat halaman
 * terasa seperti peringatan galat, bukan alur yang normal.
 */
export function SimulatePayButton({
  donation,
  onPaid,
}: {
  donation: Donation;
  onPaid: (donation: Donation) => void;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const result = await simulatePaid(donation.id, donation.claimToken);
            onPaid(result.donation);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : t("common.loadFailed"));
          } finally {
            setBusy(false);
          }
        }}
        className="group flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-warn/60 bg-warn-soft text-[15px] font-semibold text-warn transition-all duration-200 hover:bg-warn/20 active:scale-[0.99] disabled:opacity-50"
      >
        {busy ? (
          <span
            aria-hidden
            className="h-4 w-4 animate-spin rounded-full border-2 border-warn/40 border-t-warn"
          />
        ) : (
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12l4 4 10-10" />
          </svg>
        )}
        {t("donate.simulateButton")}
      </button>
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </div>
  );
}

/**
 * QR + hitung mundur. QR dikirim server sebagai SVG agar tidak perlu pustaka klien.
 *
 * Cincin berdenyut menandakan "menunggu pindai" — satu-satunya gerak berulang di
 * halaman ini, dan mati pada `prefers-reduced-motion`. Hitung mundur juga tampil
 * sebagai garis yang menyusut supaya sisa waktu terbaca sekilas.
 */
export function QrPanel({
  donation,
  onExpired,
}: {
  donation: Donation;
  onExpired: () => void;
}) {
  const { t } = useT();
  const [remaining, setRemaining] = useState(() => remainingTime(donation.expiresAt));
  const total = Math.max(1, Math.round((Date.parse(donation.expiresAt ?? "") - Date.now()) / 1000));
  const left = donation.expiresAt
    ? Math.max(0, Math.round((Date.parse(donation.expiresAt) - Date.now()) / 1000))
    : 0;

  useEffect(() => {
    const timer = setInterval(() => {
      const next = remainingTime(donation.expiresAt);
      setRemaining(next);
      if (!next) onExpired();
    }, 1000);
    return () => clearInterval(timer);
  }, [donation.expiresAt, onExpired]);

  const ratio = remaining ? Math.min(1, left / total) : 0;

  return (
    <div className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[16px] font-semibold text-ink">{t("donate.payTitle")}</p>
          <p className="mt-0.5 text-[13px] text-muted">{t("donate.payIntro")}</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-warn-soft px-3 py-1 text-[12px] font-semibold text-warn">
          <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-warn motion-reduce:animate-none" />
          {t("donate.waiting")}
        </span>
      </div>

      <div className="relative mx-auto">
        {/* Cincin berdenyut: penanda "menunggu", bukan hiasan. */}
        <span
          aria-hidden
          className="absolute -inset-3 animate-ping rounded-[var(--radius-lg)] border border-brand/25 motion-reduce:animate-none"
        />
        {donation.qrSvg ? (
          <div
            className="relative h-[240px] w-[240px] rounded-[var(--radius-md)] bg-white p-3 shadow-[0_18px_50px_-30px_rgb(0_0_0/0.9)] [&>svg]:h-full [&>svg]:w-full"
            // SVG dibuat server dari payload QR; isinya bukan masukan pengguna.
            dangerouslySetInnerHTML={{ __html: donation.qrSvg }}
          />
        ) : null}
      </div>

      {remaining ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="text-muted">{t("donate.scanHint")}</span>
            <span className="font-semibold tabular-nums text-warn">
              {t("donate.expiresIn", { time: remaining })}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full bg-warn transition-[width] duration-1000 ease-linear"
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="text-[13px] font-semibold text-danger">{t("donate.expired")}</p>
      )}
    </div>
  );
}

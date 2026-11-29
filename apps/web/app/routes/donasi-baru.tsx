import { useEffect, useState } from "react";
import { data, Link, useLoaderData, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/donasi-baru";

import { useAuthState } from "~/features/auth/session";
import { formatRupiah, type EventDetail } from "~/features/feed/api";
import { createDonation } from "~/features/donate/api";
import { translatorFromMatches, useT } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { ApiError } from "~/shared/api/client";
import { useInView } from "~/shared/hooks/use-in-view";
import { AppShell } from "~/shared/layout/app-shell";
import { formatNumber } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("donate.title")} — ${t("meta.eventTitleSuffix")}` }];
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

const PRESETS = [25_000, 50_000, 100_000, 250_000, 500_000];

/**
 * Form donasi (design.md §4.2 alur donasi).
 *
 * Dua kolom, bukan satu kolom di tengah: formulir di kiri, ringkasan yang
 * menempel di kanan. Pengguna melihat akibat setiap pilihan — nominal, penerima,
 * nama yang tampil — tanpa menggulir ke atas untuk mengingatnya.
 */
export default function NewDonationPage() {
  const { detail } = useLoaderData<typeof loader>();
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { token, ready } = useAuthState();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.05 });

  const pics = detail.personInCharge;
  const [picId, setPicId] = useState(searchParams.get("pic") ?? pics[0]?.assignmentId ?? "");
  const [amount, setAmount] = useState(50_000);
  const [donorName, setDonorName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [guestEmail, setGuestEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!picId && pics[0]) setPicId(pics[0].assignmentId);
  }, [picId, pics]);

  const selected = pics.find((pic) => pic.assignmentId === picId) ?? null;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!picId) return;

    setBusy(true);
    setError(null);
    try {
      const result = await createDonation({
        picAssignmentId: picId,
        amount,
        donorName: donorName.trim() || undefined,
        anonymous,
        guestEmail: guestEmail.trim() || undefined,
        token,
      });
      // `claim` wajib ikut di URL: halaman donasi memakainya untuk membaca
      // status donasi tamu. Tanpa itu, donatur tanpa akun langsung ditolak 403
      // setelah redirect.
      navigate(`/donasi/${result.donation.id}?claim=${encodeURIComponent(result.donation.claimToken)}`, {
        replace: true,
      });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t("common.loadFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (pics.length === 0) {
    return (
      <AppShell back>
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3">
          <h1 className="text-[26px] font-bold tracking-[-0.02em]">{t("donate.title")}</h1>
          <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong px-5 py-6 text-[14px] text-muted">
            {t("donate.noPicYet")}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell back>
      <form onSubmit={onSubmit} className="mx-auto w-full max-w-[var(--w-content)]">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
          <div ref={ref} className="flex min-w-0 flex-col gap-8">
            <header className="reveal flex flex-col gap-2" data-in={inView}>
              <Link
                to={`/bencana/${detail.event.id}`}
                className="text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
              >
                {detail.event.title}
              </Link>
              <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
                {t("donate.title")}
              </h1>
              <p className="max-w-[58ch] text-[14px] leading-relaxed text-muted">{t("donate.intro")}</p>
            </header>

            {/* ------------------------------------------------ pilih penerima */}
            <fieldset className="reveal flex flex-col gap-3" data-in={inView} style={{ "--i": 1 } as React.CSSProperties}>
              <legend className="mb-1 text-[13px] font-semibold text-ink">{t("donate.choosePic")}</legend>

              {pics.map((pic) => {
                const active = picId === pic.assignmentId;
                return (
                  <label
                    key={pic.assignmentId}
                    className={`group relative flex cursor-pointer items-start gap-3 overflow-hidden rounded-[var(--radius-lg)] border p-4 transition-all duration-300 ${
                      active
                        ? "border-brand bg-brand-soft shadow-[0_18px_40px_-32px_rgb(0_0_0/0.9)]"
                        : "border-line bg-surface hover:-translate-y-0.5 hover:border-line-strong"
                    }`}
                  >
                    <input
                      type="radio"
                      name="pic"
                      value={pic.assignmentId}
                      checked={active}
                      onChange={() => setPicId(pic.assignmentId)}
                      className="sr-only"
                    />

                    {/* Penanda pilihan: cincin yang mengisi, bukan radio kecil. */}
                    <span
                      aria-hidden
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        active ? "border-brand bg-brand" : "border-line-strong"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full bg-[var(--color-brand-fg)] transition-transform duration-200 ${
                          active ? "scale-100" : "scale-0"
                        }`}
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-ink">{pic.displayName}</span>
                        {pic.verified ? <Badge tone="verified">{t("event.verified")}</Badge> : null}
                      </span>
                      <span className="mt-1 block text-[13px] tabular-nums text-muted">
                        {t("event.raised")} {formatRupiah(Number(pic.totalIn), intl)} ·{" "}
                        {formatNumber(pic.donationCount, intl)} {t("event.donorCount").toLowerCase()}
                      </span>
                    </span>

                    <span
                      aria-hidden
                      className={`absolute inset-x-0 top-0 h-px origin-left bg-brand transition-transform duration-500 ${
                        active ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </label>
                );
              })}
            </fieldset>

            {/* -------------------------------------------------------- nominal */}
            <div className="reveal flex flex-col gap-3" data-in={inView} style={{ "--i": 2 } as React.CSSProperties}>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
                {t("donate.amount")}
                <span className="relative">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[15px] font-semibold text-subtle"
                  >
                    Rp
                  </span>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={amount}
                    onChange={(event) => setAmount(Number(event.target.value))}
                    className="h-14 w-full rounded-[var(--radius-md)] border border-line bg-surface-2 pl-11 pr-4 text-[20px] font-semibold tabular-nums text-ink outline-none transition-colors focus:border-brand"
                  />
                </span>
              </label>

              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    aria-pressed={amount === preset}
                    className={`h-10 rounded-full border px-4 text-[13px] font-semibold tabular-nums transition-all duration-200 active:scale-95 ${
                      amount === preset
                        ? "border-brand bg-brand text-[var(--color-brand-fg)]"
                        : "border-line-strong text-muted hover:border-brand/60 hover:text-ink"
                    }`}
                  >
                    {formatRupiah(preset, intl)}
                  </button>
                ))}
              </div>
              <span className="text-[12px] text-subtle">{t("donate.amountHint")}</span>
            </div>

            {/* --------------------------------------------------------- donatur */}
            <div className="reveal flex flex-col gap-4" data-in={inView} style={{ "--i": 3 } as React.CSSProperties}>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
                {t("donate.donorName")}
                <input
                  value={donorName}
                  onChange={(event) => setDonorName(event.target.value)}
                  placeholder={t("donate.donorNamePlaceholder")}
                  disabled={anonymous}
                  className="h-11 rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 text-[14px] font-normal text-ink outline-none transition-colors focus:border-brand disabled:opacity-50"
                />
              </label>

              <label className="flex items-center gap-2.5 text-[13px] text-muted">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(event) => setAnonymous(event.target.checked)}
                  className="h-4 w-4 accent-[var(--color-brand)]"
                />
                {t("donate.anonymous")}
              </label>

              {ready && !token ? (
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
                  {t("donate.guestEmail")}
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(event) => setGuestEmail(event.target.value)}
                    className="h-11 rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 text-[14px] font-normal text-ink outline-none transition-colors focus:border-brand"
                  />
                  <span className="text-[12px] font-normal text-subtle">{t("donate.guestEmailHint")}</span>
                </label>
              ) : null}
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-[var(--radius-md)] border border-danger/40 bg-danger-soft px-4 py-3 text-[13px] text-danger"
              >
                {error}
              </p>
            ) : null}
          </div>

          {/* ------------------------------------------------------------ ringkasan */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-line bg-surface p-5">
              <h2 className="text-[13px] font-semibold text-subtle">{t("donate.summary")}</h2>

              <div>
                <p className="text-[12px] text-subtle">{t("donate.summaryTo")}</p>
                <p className="mt-0.5 text-[15px] font-semibold text-ink">
                  {selected?.displayName ?? "—"}
                </p>
              </div>

              <div className="border-t border-line pt-3">
                <p className="text-[12px] text-subtle">{t("donate.summaryAmount")}</p>
                <p className="mt-0.5 text-[28px] font-bold leading-none tabular-nums text-ink transition-all duration-300">
                  {formatRupiah(Number.isFinite(amount) ? amount : 0, intl)}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  {anonymous ? t("donate.anonymousDonor") : donorName.trim() || t("donate.summaryAsGuest")}
                </p>
              </div>

              <button
                type="submit"
                disabled={busy || !picId}
                className="group flex h-12 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong disabled:opacity-45"
              >
                {busy ? t("donate.creating") : t("donate.submit")}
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
              </button>

              <p className="text-[12px] leading-relaxed text-subtle">{t("donate.summaryNote")}</p>
            </div>
          </aside>
        </div>
      </form>
    </AppShell>
  );
}

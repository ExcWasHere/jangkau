import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { useT } from "~/i18n";
import { useReducedMotion } from "~/shared/hooks/use-reduced-motion";
import { useTypewriter } from "~/shared/hooks/use-typewriter";
import { Megamendung } from "~/shared/ui/megamendung";

const SESSION_KEY = "jk.intro";

/**
 * Layar pembuka typewriter (design.md §4.5).
 *
 * Tampil **sekali per sesi tab**, bisa dilewati kapan saja (klik, tombol apa pun,
 * atau tombol Lewati), dan tidak pernah menjadi jalan buntu:
 * - tanpa JavaScript panel tidak pernah dirender, form langsung terlihat;
 * - `prefers-reduced-motion` melewatinya sepenuhnya;
 * - teks yang diketik `aria-hidden`, kalimat penuhnya ada di elemen `sr-only`.
 *
 * Form dirender di balik panel dan diberi `inert` selama pembuka tampil, supaya
 * pembaca layar tidak menjelajahinya sebelum waktunya.
 */
export function IntroOverlay({ onDone }: { onDone: () => void }) {
  const { t } = useT();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  const enabled = !reduced;

  const wordmark = useTypewriter("JANGKAU", { speed: 70, delay: 150, enabled });
  const tagline = useTypewriter(t("landing.heroTitle1"), { speed: 28, delay: 800, enabled });

  useEffect(() => {
    // Keputusan tampil/tidak diambil di klien: SSR tidak boleh bergantung pada
    // sessionStorage, dan panel yang berkedip lalu hilang lebih buruk daripada
    // tidak ada panel.
    let seen = true;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      seen = true;
    }

    if (seen || !enabled) {
      onDone();
      return;
    }

    setVisible(true);
    sessionStorage.setItem(SESSION_KEY, "1");
  }, [enabled, onDone]);

  // Panel terangkat 240 ms setelah tagline selesai.
  useEffect(() => {
    if (!visible || !enabled) return;
    const timer = window.setTimeout(() => setLeaving(true), 1850);
    return () => window.clearTimeout(timer);
  }, [visible, enabled]);

  useEffect(() => {
    if (!leaving) return;
    // Panel harus benar-benar dilepas, bukan hanya dibuat transparan: elemen
    // dengan opacity 0 tetap bisa difokuskan dan tetap dibacakan pembaca layar.
    const timer = window.setTimeout(() => {
      setGone(true);
      onDone();
    }, 240);
    return () => window.clearTimeout(timer);
  }, [leaving, onDone]);

  // Ketuk di mana saja atau tombol apa pun melewati pembuka.
  useEffect(() => {
    if (!visible) return;
    const skip = () => setLeaving(true);
    window.addEventListener("keydown", skip, { once: true });
    return () => window.removeEventListener("keydown", skip);
  }, [visible]);

  if (!visible || gone) return null;

  return (
    <div
      className={`fixed inset-0 z-[var(--z-intro)] flex flex-col items-center justify-center gap-4 bg-canvas transition-all duration-240 ${
        leaving ? "-translate-y-2 opacity-0" : "translate-y-0 opacity-100"
      }`}
      onClick={() => setLeaving(true)}
      role="presentation"
    >
      {/*
        `isolate` wajib di sini. Motif digambar oleh `::before` ber-`z-index:-1`;
        tanpa stacking context sendiri, lapisan itu lolos ke belakang latar
        `bg-canvas` panel pembuka dan motifnya tidak pernah terlihat — persis
        yang terjadi sebelum perbaikan ini. Dengan `isolate`, lapisan negatif
        terkurung di dalam kotak motif, sementara isi yang dirender sesudahnya
        tetap berada di atas.
      */}
      <Megamendung opacity={0.1} size={320} drift className="absolute inset-0 isolate" />

      <p className="sr-only">{t("signIn.introSr")}</p>

      <div aria-hidden className="relative flex flex-col items-center gap-3">
        <span className="flex items-baseline text-[56px] font-extrabold tracking-[-0.03em]">
          {wordmark.shown}
          <span
            className={`ml-1 inline-block h-2.5 w-2.5 rounded-full bg-brand transition-transform duration-150 ${
              wordmark.done ? "scale-100" : "scale-0"
            }`}
          />
          {!wordmark.done && <span className="ml-1 h-[42px] w-[2px] animate-pulse bg-ink" />}
        </span>
        <span className="min-h-6 text-[15px] text-muted">
          {tagline.shown}
          {wordmark.done && !tagline.done && (
            <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-muted align-middle" />
          )}
        </span>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setLeaving(true);
        }}
        className="absolute bottom-8 right-6 flex h-11 items-center rounded-[var(--radius-md)] px-3 text-[14px] font-semibold text-muted hover:bg-surface-2 hover:text-ink"
      >
        {t("signIn.skip")}
      </button>
    </div>
  );
}

/**
 * Tombol Kembali halaman masuk (design.md §4.5).
 *
 * Selalu menuju landing page (`/`). Versi sebelumnya memakai `history.back()`
 * ketika ada riwayat, sehingga pengguna yang tiba dari tautan berbagi mendarat
 * di situs lain, dan pengguna yang datang dari dasbor kembali ke halaman yang
 * butuh sesi. Tujuan yang pasti lebih baik daripada "ke mana pun sebelumnya".
 *
 * `onBack` tetap ada untuk langkah di dalam satu halaman (pemilih tipe akun →
 * form), di mana mundur satu langkah form memang yang diharapkan.
 */
export function BackButton({ onBack }: { onBack?: () => void }) {
  const { t } = useT();
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        if (onBack) {
          onBack();
          return;
        }
        navigate("/");
      }}
      className="flex h-11 items-center gap-1.5 rounded-[var(--radius-md)] px-2 text-[14px] font-semibold text-muted hover:bg-surface-2 hover:text-ink"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {t("signIn.back")}
    </button>
  );
}

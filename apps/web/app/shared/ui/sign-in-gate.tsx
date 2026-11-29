import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { useT } from "~/i18n";
import { Megamendung } from "~/shared/ui/megamendung";

/**
 * Gerbang masuk untuk aksi yang butuh akun (dukungan, lapor konten).
 *
 * Sebelumnya aksi ini hanya memunculkan toast di sudut layar. Toast mudah
 * terlewat, dan pengguna ditinggal di halaman yang sama tanpa tahu harus apa.
 * Dialog ini menyebut alasannya, lalu menawarkan jalan keluar: masuk sekarang
 * (dengan `?next=` supaya kembali ke halaman ini) atau lanjut membaca.
 */
function SignInGate({
  open,
  message,
  onClose,
}: {
  open: boolean;
  message: string;
  onClose: () => void;
}) {
  const { t } = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center bg-[var(--color-overlay)] p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-gate-title"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[420px] overflow-hidden rounded-t-[var(--radius-lg)] border border-line bg-surface p-6 shadow-[var(--shadow-pop)] sm:rounded-[var(--radius-lg)]"
      >
        <Megamendung opacity={0.05} size={200} className="pointer-events-none absolute inset-0 -z-10" />

        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-text">
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 id="signin-gate-title" className="text-[17px] font-semibold text-ink">
              {t("gate.title")}
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed text-muted">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            onClick={() => navigate(`/masuk?next=${next}`)}
            className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-md)] bg-brand text-[14px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong"
          >
            {t("gate.signIn")}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-md)] border border-line-strong text-[14px] font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            {t("gate.later")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Pasangan hook untuk komponen yang punya aksi berbayar-sesi.
 *
 *   const gate = useSignInGate();
 *   if (!gate.require(token, t("gate.support"))) return;
 *   ...
 *   return <>{gate.dialog}...</>;
 */
export function useSignInGate() {
  const [state, setState] = useState<{ open: boolean; message: string }>({
    open: false,
    message: "",
  });

  const require = useCallback((token: string | null, message: string) => {
    if (token) return true;
    setState({ open: true, message });
    return false;
  }, []);

  const dialog = (
    <SignInGate
      open={state.open}
      message={state.message}
      onClose={() => setState((current) => ({ ...current, open: false }))}
    />
  );

  return { require, dialog };
}

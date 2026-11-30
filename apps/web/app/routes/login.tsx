import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/login";

import { isSupabaseConfigured } from "~/shared/lib/env";
import { useRedirectIfAuthenticated } from "~/features/auth/session";
import { getSupabaseBrowserClient } from "~/shared/lib/supabase";
import { AuthCarousel } from "~/features/auth/login-carousel";
import { BackButton, IntroOverlay } from "~/features/auth/intro";
import { translatorFromMatches, useT } from "~/i18n";
import { TextField } from "~/shared/ui/field";
import { Megamendung } from "~/shared/ui/megamendung";
import { writeNameCookie } from "~/shared/lib/identity";
import { Wordmark } from "~/shared/ui/wordmark";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: t("meta.signInTitle") }];
}

/**
 * Halaman masuk (design.md §4.5).
 *
 * Satu halaman melayani masuk **dan** jalan ke pembuatan akun: landing hanya
 * punya satu tombol, Masuk, menuju sini. `?next=` dihormati setelah berhasil
 * masuk supaya dukungan yang ditekan sebelum login tidak hilang.
 */
export default function Login() {
  const { t } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Tanpa `?next=`, pengguna mendarat di dasbor — bukan di landing. Halaman
  // publik yang mereka sudah lihat tidak perlu diulang setelah masuk.
  const next = params.get("next") ?? "/dashboard";
  // Sudah punya sesi: langsung ke tujuan, bukan ke beranda.
  const { ready: sessionReady } = useRedirectIfAuthenticated(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const finishIntro = useCallback(() => setIntroDone(true), []);

  async function signInWithGoogle() {
    setError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${next}` },
      });
      if (oauthError) throw oauthError;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("auth.googleFailed"));
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data: signIn, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;

      // Simpan nama sebelum berpindah halaman: dasbor membacanya di server
      // supaya judul "Selamat datang, …" sudah ada di HTML pertama.
      const name = signIn.user?.user_metadata?.full_name as string | undefined;
      if (name) writeNameCookie(name);

      navigate(next, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("auth.signInFailed"));
    } finally {
      setBusy(false);
    }
  }

  // `inert` selama pembuka tampil: form sudah dirender di DOM (SSR) tetapi
  // belum bisa difokuskan, sehingga Tab tidak melompat ke balik panel.
  const inert = introDone ? undefined : true;

  return (
    <>
      <IntroOverlay onDone={finishIntro} />

      <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <AuthCarousel />

        <div className="flex flex-col px-5 py-4 sm:px-8">
          <div className="flex items-center justify-between">
            <BackButton />
            <div className="lg:hidden">
              <Wordmark />
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-[var(--w-form)] flex-1 flex-col justify-center py-8">
            <div inert={inert} className="flex flex-col gap-6">
              <div>
                <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
                  {t("signIn.title")}
                </h1>
                <p className="mt-2 text-[15px] text-muted">{t("signIn.intro")}</p>
              </div>

              {!isSupabaseConfigured && (
                <p className="rounded-[var(--radius-md)] border border-brand-line bg-brand-soft p-3 text-[13px] text-brand-text">
                  {t("auth.supabaseMissing")}
                </p>
              )}

              {/* Google di atas karena paling cepat — satu ketukan, tanpa kata sandi. */}
              <button
                type="button"
                disabled={busy || !isSupabaseConfigured}
                onClick={() => void signInWithGoogle()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-line-strong text-[14px] font-semibold text-ink hover:bg-surface-2 disabled:opacity-45"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5">
                  <path
                    fill="#4285F4"
                    d="M21.6 12.2c0-.7-.06-1.4-.18-2H12v3.8h5.4a4.6 4.6 0 01-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.7 0 4.9-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H3.1v2.6A10 10 0 0012 22z"
                  />
                  <path fill="#FBBC05" d="M6.4 14a6 6 0 010-4V7.4H3.1a10 10 0 000 9.2L6.4 14z" />
                  <path
                    fill="#EA4335"
                    d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 003.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z"
                  />
                </svg>
                {t("signIn.google")}
              </button>

              <div className="flex items-center gap-3 text-[12px] text-subtle">
                <span className="h-px flex-1 bg-line" />
                {t("signIn.or")}
                <span className="h-px flex-1 bg-line" />
              </div>

              <form onSubmit={onSubmit} className="flex flex-col gap-4">
                <TextField
                  label={t("signIn.email")}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />

                <div className="relative">
                  <TextField
                    label={t("signIn.password")}
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? t("signIn.hidePassword") : t("signIn.showPassword")}
                    className="absolute right-1 top-[1.85rem] flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-muted hover:text-ink"
                  >
                    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                      {showPassword ? (
                        <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.4 5.4A9.9 9.9 0 0112 5c5 0 9 4.5 9 7 0 .9-.6 2.1-1.7 3.3M6.2 6.9C3.9 8.4 3 10.4 3 12c0 2.5 4 7 9 7 1.3 0 2.5-.3 3.6-.8" />
                      ) : (
                        <>
                          <path d="M3 12s3.6-7 9-7 9 7 9 7-3.6 7-9 7-9-7-9-7z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="rounded-[var(--radius-md)] border border-danger/40 bg-danger-soft p-3 text-[13px] text-danger"
                  >
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy || !isSupabaseConfigured || !sessionReady}
                  className="h-12 rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)] hover:bg-brand-strong disabled:opacity-45"
                >
                  {busy || !sessionReady ? t("auth.processing") : t("signIn.submit")}
                </button>
              </form>

              <p className="text-[14px] text-muted">
                {t("signIn.noAccount")}{" "}
                <Link to="/daftar" className="inline-flex min-h-11 items-center font-semibold text-brand-text hover:underline">
                  {t("signIn.createAccount")}
                </Link>
              </p>

              <div className="border-t border-line pt-4">
                <p className="text-[13px] text-muted">
                  {t("signIn.guest")}{" "}
                  <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">
                    {t("signIn.continueGuest")}
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <Megamendung opacity={0.1} size={320} className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 lg:hidden" />
        </div>
      </main>
    </>
  );
}

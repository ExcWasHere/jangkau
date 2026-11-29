import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/register";

import type { AccountType, DistributorLabel } from "@jangkau/shared";

import { isSupabaseConfigured } from "~/shared/lib/env";
import { useRedirectIfAuthenticated } from "~/features/auth/session";
import { getSupabaseBrowserClient } from "~/shared/lib/supabase";
import { BackButton } from "~/features/auth/intro";
import { translatorFromMatches, useT } from "~/i18n";
import { Wordmark } from "~/shared/ui/wordmark";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: t("meta.signUpTitle") }];
}

const LABELS = [
  { value: "organization", title: "signUp.labelOrganization", body: "signUp.labelOrganizationBody", docs: "signUp.labelOrganizationDocs" },
  { value: "volunteer", title: "signUp.labelVolunteer", body: "signUp.labelVolunteerBody", docs: "signUp.labelVolunteerDocs" },
  { value: "creator", title: "signUp.labelCreator", body: "signUp.labelCreatorBody", docs: "signUp.labelCreatorDocs" },
] as const;

/**
 * Pemilih tipe akun (design.md §7.2).
 *
 * Dua langkah, bukan satu form panjang: tipe akun menentukan seluruh pengalaman
 * berikutnya, jadi diperlakukan sebagai halaman tersendiri. Kartu penuh, bukan
 * radio kecil — dan tanpa istilah teknis (`resident`, `distributor`) di UI.
 *
 * Tombol Kembali mundur satu langkah di dalam halaman ini, bukan keluar, supaya
 * pengguna yang salah pilih tidak kehilangan isian yang sudah diketik.
 */
export default function Register() {
  const { t } = useT();
  const navigate = useNavigate();
  useRedirectIfAuthenticated();

  const [step, setStep] = useState<"type" | "form">("type");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>("resident");
  const [label, setLabel] = useState<DistributorLabel>("volunteer");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone, account_type: accountType },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });
      if (signUpError) throw signUpError;

      // Bila konfirmasi email dimatikan, sesi langsung tersedia.
      if (data.session) {
        // Penyalur mendarat di dasbor: langkah berikutnya adalah verifikasi, dan
        // banner di sana menyebutkannya (§7.2.4).
        navigate(accountType === "distributor" ? "/dashboard" : "/", { replace: true });
        return;
      }
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("auth.signUpFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[var(--w-form)] flex-col justify-center gap-4 px-5">
        <h1 className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold">
          {t("auth.checkEmailTitle")}
        </h1>
        <p className="text-[14px] text-muted">{t("auth.checkEmailBody", { email })}</p>
        <Link to="/masuk" className="text-[14px] font-semibold text-brand-text hover:underline">
          {t("auth.goToSignIn")}
        </Link>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col px-5 py-4">
      <div className="flex items-center justify-between">
        <BackButton
          onBack={
            step === "form"
              ? () => setStep("type")
              : () => {
                  if (window.history.length > 1) navigate(-1);
                  else navigate("/masuk");
                }
          }
        />
        <Wordmark />
      </div>

      <div className="mx-auto flex w-full max-w-[var(--w-form)] flex-1 flex-col justify-center py-8">
        {step === "type" ? (
          <div className="flex flex-col gap-6">
            <h1 className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]">
              {t("signUp.chooseType")}
            </h1>

            <div role="radiogroup" aria-label={t("signUp.chooseType")} className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
              {(
                [
                  { value: "resident", title: "signUp.residentTitle", body: "signUp.residentBody", icon: "M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9z" },
                  { value: "distributor", title: "signUp.distributorTitle", body: "signUp.distributorBody", icon: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9" },
                ] as const
              ).map((option) => {
                const selected = accountType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAccountType(option.value)}
                    className={`flex min-h-[120px] flex-col items-start gap-2 rounded-[var(--radius-md)] border p-4 text-left transition-colors ${
                      selected
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-surface hover:border-line-strong"
                    }`}
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="h-6 w-6 text-ink"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={option.icon} />
                    </svg>
                    <span className="text-[16px] font-semibold text-ink">{t(option.title)}</span>
                    <span className="text-[13px] leading-relaxed text-muted">{t(option.body)}</span>
                  </button>
                );
              })}
            </div>

            {accountType === "distributor" && (
              <div role="radiogroup" aria-label={t("signUp.labelTitle")} className="flex flex-col gap-2">
                <p className="text-[13px] font-semibold text-ink">{t("signUp.labelTitle")}</p>
                {LABELS.map((option) => {
                  const selected = label === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setLabel(option.value)}
                      className={`flex flex-col items-start rounded-[var(--radius-md)] border p-3 text-left transition-colors ${
                        selected ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
                      }`}
                    >
                      <span className="text-[14px] font-semibold text-ink">{t(option.title)}</span>
                      <span className="text-[12px] text-muted">{t(option.body)}</span>
                      <span className="mt-1 text-[12px] text-subtle">{t(option.docs)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Kalimat penenang: tanpa ini, Warga mengira tidak boleh membantu. */}
            <p className="text-[13px] leading-relaxed text-muted">{t("signUp.reassurance")}</p>

            <button
              type="button"
              onClick={() => setStep("form")}
              className="h-12 rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)] hover:bg-brand-strong"
            >
              {t("signUp.continue")}
            </button>

            <p className="text-[14px] text-muted">
              {t("auth.hasAccount")}{" "}
              <Link to="/masuk" className="font-semibold text-brand-text hover:underline">
                {t("auth.signIn")}
              </Link>
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div>
              <h1 className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]">
                {t("signUp.title")}
              </h1>
              <p className="mt-2 text-[14px] text-muted">
                {accountType === "distributor" ? t("signUp.distributorTitle") : t("signUp.residentTitle")}
                {accountType === "distributor" &&
                  ` · ${t(LABELS.find((option) => option.value === label)!.title)}`}
              </p>
            </div>

            {!isSupabaseConfigured && (
              <p className="rounded-[var(--radius-md)] border border-brand-line bg-brand-soft p-3 text-[13px] text-brand-text">
                {t("auth.supabaseMissing")}
              </p>
            )}

            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              {[
                { key: "fullName", label: t("auth.fullName"), type: "text", auto: "name", value: fullName, set: setFullName, extra: { minLength: 3 } },
                { key: "email", label: t("auth.email"), type: "email", auto: "email", value: email, set: setEmail, extra: {} },
                { key: "phone", label: t("auth.phone"), type: "tel", auto: "tel", value: phone, set: setPhone, extra: { inputMode: "tel" as const, placeholder: t("auth.phonePlaceholder") } },
              ].map((field) => (
                <label key={field.key} className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
                  {field.label}
                  <input
                    type={field.type}
                    autoComplete={field.auto}
                    required={field.key !== "phone"}
                    value={field.value}
                    onChange={(event) => field.set(event.target.value)}
                    className="h-11 rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 text-[15px] font-normal text-ink outline-none focus:border-brand"
                    {...field.extra}
                  />
                </label>
              ))}

              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
                {t("auth.password")}
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 rounded-[var(--radius-md)] border border-line bg-surface-2 px-3 text-[15px] font-normal text-ink outline-none focus:border-brand"
                />
                <span className="text-[12px] font-normal text-subtle">min 8</span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-danger/40 bg-danger-soft p-3 text-[13px] text-danger"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !isSupabaseConfigured}
                className="h-12 rounded-[var(--radius-md)] bg-brand text-[15px] font-semibold text-[var(--color-brand-fg)] hover:bg-brand-strong disabled:opacity-45"
              >
                {busy ? t("auth.processing") : t("signUp.finish")}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

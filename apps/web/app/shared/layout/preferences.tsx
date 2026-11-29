import { useEffect, useRef, useState } from "react";

import { useAuthState } from "~/features/auth/session";
import { useT } from "~/i18n";
import {
  LOCALE_COOKIE,
  LOCALE_LABELS,
  LOCALES,
  THEME_COOKIE,
  type Locale,
  type Theme,
} from "~/i18n/config";
import { apiFetch } from "~/shared/api/client";

const THEME_KEYS: Theme[] = ["dark", "light", "system"];

function writeCookie(name: string, value: string) {
  // Satu tahun, path root, SameSite=Lax: cukup untuk preferensi tampilan.
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

function applyTheme(theme: Theme) {
  const resolved =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : theme;

  document.documentElement.dataset.theme = resolved;
  localStorage.setItem("jangkau-theme", theme);
  writeCookie(THEME_COOKIE, theme);
}

/**
 * Logika preferensi dipakai dua tempat: menu dropdown di navbar dan daftar radio
 * di menu ponsel. Disatukan di sini supaya keduanya tidak bisa berbeda perilaku.
 */
function usePreferences() {
  const { locale } = useT();
  const { token } = useAuthState();
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const stored = localStorage.getItem("jangkau-theme");
    if (stored === "dark" || stored === "light" || stored === "system") setTheme(stored);
  }, []);

  async function persist(patch: { theme?: Theme; locale?: Locale }) {
    if (!token) return;
    try {
      await apiFetch("/me/preferences", {
        method: "PATCH",
        token,
        body: JSON.stringify(patch),
      });
    } catch {
      // Preferensi lokal sudah berlaku; kegagalan menyimpan ke akun bukan
      // alasan mengganggu pengguna dengan galat.
    }
  }

  function changeTheme(next: Theme) {
    setTheme(next);
    applyTheme(next);
    void persist({ theme: next });
  }

  function changeLocale(next: Locale) {
    writeCookie(LOCALE_COOKIE, next);
    void persist({ locale: next });
    // Bahasa memengaruhi HTML yang dirender server, jadi halaman dimuat ulang.
    window.location.reload();
  }

  return { locale, theme, changeTheme, changeLocale };
}

/** Daftar radio bahasa dan tema, dipakai di menu ponsel. */
export function PreferencesInline() {
  const { t } = useT();
  const { locale, theme, changeTheme, changeLocale } = usePreferences();

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[12px] font-semibold text-subtle">{t("shell.menuLanguage")}</legend>
        {LOCALES.map((value) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-2 text-[15px] hover:bg-surface-2"
          >
            <input
              type="radio"
              name="locale-mobile"
              value={value}
              checked={locale === value}
              onChange={() => changeLocale(value)}
            />
            {LOCALE_LABELS[value]}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[12px] font-semibold text-subtle">{t("shell.menuTheme")}</legend>
        {THEME_KEYS.map((value) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-md)] px-2 text-[15px] hover:bg-surface-2"
          >
            <input
              type="radio"
              name="theme-mobile"
              value={value}
              checked={theme === value}
              onChange={() => changeTheme(value)}
            />
            {value === "dark"
              ? t("preferences.themeDark")
              : value === "light"
                ? t("preferences.themeLight")
                : t("preferences.themeSystem")}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

/**
 * Pemilih bahasa dan tema untuk navbar. Preferensi berlaku seketika di perangkat
 * ini dan disimpan ke akun bila pengguna login, supaya ikut di perangkat lain.
 */
export function PreferencesMenu() {
  const { t } = useT();
  const { locale, theme, changeTheme, changeLocale } = usePreferences();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${t("preferences.language")} / ${t("preferences.theme")}`}
        className="flex h-11 min-w-11 items-center justify-center rounded-[var(--radius-md)] px-2 text-[13px] font-semibold text-muted hover:bg-surface-2 hover:text-ink"
      >
        {locale.toUpperCase()}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={`${t("preferences.language")} / ${t("preferences.theme")}`}
          className="absolute right-0 top-full z-[var(--z-modal)] mt-2 w-56 rounded-[var(--radius-lg)] border border-line bg-surface p-3 shadow-[var(--shadow-pop)]"
        >
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-[12px] font-semibold text-subtle">
              {t("preferences.language")}
            </legend>
            {LOCALES.map((value) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-[13px] hover:bg-surface-2"
              >
                <input
                  type="radio"
                  name="locale"
                  value={value}
                  checked={locale === value}
                  onChange={() => changeLocale(value)}
                />
                {LOCALE_LABELS[value]}
              </label>
            ))}
          </fieldset>

          <hr className="my-2 border-line" />

          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-[12px] font-semibold text-subtle">
              {t("preferences.theme")}
            </legend>
            {THEME_KEYS.map((value) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2 py-1.5 text-[13px] hover:bg-surface-2"
              >
                <input
                  type="radio"
                  name="theme"
                  value={value}
                  checked={theme === value}
                  onChange={() => changeTheme(value)}
                />
                {value === "dark"
                  ? t("preferences.themeDark")
                  : value === "light"
                    ? t("preferences.themeLight")
                    : t("preferences.themeSystem")}
              </label>
            ))}
          </fieldset>
        </div>
      ) : null}
    </div>
  );
}

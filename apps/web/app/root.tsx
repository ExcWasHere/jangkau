import type { Route } from "./+types/root";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";

import { DEFAULT_LOCALE, DEFAULT_THEME, type Locale, type Theme } from "~/i18n/config";
import { I18nProvider, createTranslator, readThemeCookie, resolveLocale } from "~/i18n";
import "./app.css";

export const links: Route.LinksFunction = () => [
  // Font self-host (§3.3): dua berkas variable subset latin, ~69 KB total.
  // Hanya keluarga display yang di-preload karena ia yang muncul di LCP.
  {
    rel: "preload",
    href: "/fonts/bricolage-grotesque-latin.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

/**
 * Bahasa dan tema ditentukan di server dari cookie, sehingga HTML pertama
 * sudah memakai bahasa dan tema yang benar. Tanpa ini, pengguna mode terang
 * melihat kedip gelap setiap kali berpindah halaman.
 */
export async function loader({ request }: Route.LoaderArgs) {
  return {
    locale: resolveLocale(request),
    theme: readThemeCookie(request.headers.get("cookie")) ?? DEFAULT_THEME,
  };
}

/** Nilai yang dipakai bila loader belum jalan (mis. halaman galat). */
function useRootPreferences(): { locale: Locale; theme: Theme } {
  const data = useRouteLoaderData<typeof loader>("root");
  return {
    locale: data?.locale ?? DEFAULT_LOCALE,
    theme: data?.theme ?? DEFAULT_THEME,
  };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { locale, theme } = useRootPreferences();

  return (
    /*
     * `suppressHydrationWarning` wajib di elemen ini.
     *
     * Skrip tema di `<head>` menulis `data-theme` (untuk preferensi "system")
     * sebelum React sempat berjalan, jadi markup klien memang berbeda dari
     * hasil server. Tanpa penanda ini React menganggap hidrasi gagal dan
     * me-render ulang seluruh dokumen.
     */
    <html lang={locale} data-theme={theme === "system" ? "dark" : theme} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={theme === "light" ? "#fbf8f6" : "#120f0e"} />
        {/*
          Cadangan tanpa JavaScript: `.reveal` disembunyikan sampai hook
          `use-in-view` menandainya masuk layar, jadi tanpa JS isinya tidak
          akan pernah muncul. Gaya ini hanya berlaku ketika skrip dimatikan.
        */}
        <noscript>
          <style>{`.reveal{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
        {/*
          Preferensi "system" diselesaikan di klien sebelum cat pertama, jadi
          skrip ini harus berada di `<head>`; di `<body>` pengguna sempat
          melihat kedip gelap→terang. Penghemat data mendapat latar kaca pekat
          tanpa blur, yang jauh lebih murah di perangkat kelas menengah.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;try{if(d.dataset.theme==="dark"&&localStorage.getItem("jangkau-theme")==="system"){d.dataset.theme=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}var c=navigator.connection||{};if(c.saveData){d.classList.add("no-blur");}}catch(e){}})();`,
          }}
        />
        <Meta />
        <Links />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { locale } = useRootPreferences();

  return (
    <I18nProvider locale={locale}>
      <Outlet />
    </I18nProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { locale } = useRootPreferences();
  const t = createTranslator(locale);

  let title = t("common.errorTitle");
  let detail = t("common.errorDetail");

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? t("common.notFoundTitle") : `Error ${error.status}`;
    detail = error.status === 404 ? t("common.notFoundDetail") : error.statusText;
  } else if (import.meta.env.DEV && error instanceof Error) {
    detail = error.message;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <p className="text-sm font-semibold text-brand-text">Jangkau</p>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted">{detail}</p>
      <a
        href="/"
        className="w-fit rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
      >
        {t("common.backToHome")}
      </a>
    </main>
  );
}

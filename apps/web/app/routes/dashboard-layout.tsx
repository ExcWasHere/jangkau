import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import type { Route } from "./+types/dashboard-layout";

import { useAuthState } from "~/features/auth/session";
import { DashboardProvider, useDashboard } from "~/features/dashboard/context";
import { OfflineIndicator } from "~/features/offline/indicator";
import { useOfflineSync } from "~/features/offline/use-offline-sync";
import { useT } from "~/i18n";
import { DashboardShell } from "~/shared/layout/dashboard-shell";
import { readNameCookie } from "~/shared/lib/identity";
import { ToastProvider } from "~/shared/ui/toast";

export function meta({ matches }: Route.MetaArgs) {
  // Judul per halaman ditentukan anak; layout hanya menyediakan awalan.
  void matches;
  return [];
}

export async function loader({ request }: Route.LoaderArgs) {
  return { name: readNameCookie(request.headers.get("cookie")) };
}

/**
 * Kerangka **satu-satunya** untuk semua halaman dasbor.
 *
 * Semua peran memakai layout ini: sidebar yang sama, grup menu yang sama, hanya
 * isi grup yang bertambah sesuai peran. Halaman di dalamnya tidak membawa
 * navbar, footer, atau sidebar sendiri — itu sebabnya dulu ada dua kerangka
 * berbeda yang tampak seperti dua aplikasi.
 *
 * Penjagaan sesi juga di sini, bukan di tiap halaman: satu tempat untuk
 * diubah, dan tidak ada halaman yang lupa memasang penjaga.
 */
export default function DashboardLayout({ loaderData }: Route.ComponentProps) {
  const { t } = useT();
  const { session, ready } = useAuthState();

  const metadataName = (session?.user.user_metadata?.full_name as string | undefined) ?? null;
  const displayName = loaderData.name ?? metadataName ?? t("dash.roleResident");

  if (!ready) {
    // Kerangka langsung dengan judul dari cookie: elemen LCP sudah ada di HTML
    // pertama dan tidak bergeser saat sesi selesai dibaca.
    return (
      <DashboardShell role="resident" displayName={displayName}>
        <p className="sr-only">{t("common.loadingSession")}</p>
      </DashboardShell>
    );
  }

  if (!session) return <Navigate to="/masuk" replace />;

  return (
    <DashboardProvider displayName={displayName}>
      <DashboardChrome displayName={displayName} />
    </DashboardProvider>
  );
}

/** Bagian yang butuh peran, jadi harus berada di dalam provider. */
function DashboardChrome({ displayName }: { displayName: string }) {
  const { t } = useT();
  const { role } = useDashboard();
  const offline = useOfflineSync();
  const location = useLocation();
  const [announced, setAnnounced] = useState(false);

  // Fokus kembali ke konten setiap berpindah halaman, kecuali kunjungan pertama.
  useEffect(() => {
    if (!announced) {
      setAnnounced(true);
      return;
    }
    document.getElementById("konten")?.focus();
  }, [location.pathname, announced]);

  return (
    <ToastProvider>
      <DashboardShell role={role} displayName={displayName}>
        <OfflineIndicator
          pending={offline.pending}
          failed={offline.failed}
          syncing={offline.syncing}
          online={offline.online}
          onSync={() => void offline.syncNow()}
        />
        <div id="konten" tabIndex={-1} className="focus:outline-none">
          <Outlet />
        </div>
        <p className="sr-only" aria-live="polite">
          {t("dash.title")}
        </p>
      </DashboardShell>
    </ToastProvider>
  );
}

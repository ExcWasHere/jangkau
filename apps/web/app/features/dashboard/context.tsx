import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { useAuthState } from "~/features/auth/session";
import { useT } from "~/i18n";
import { ApiError } from "~/shared/api/client";
import { writeNameCookie } from "~/shared/lib/identity";
import {
  fetchDashboard,
  readCachedDashboard,
  writeCachedDashboard,
  type DashboardSummary,
} from "./api";

type DashboardContextValue = {
  /** Ringkasan terakhir yang diketahui; `null` hanya pada kunjungan pertama. */
  summary: DashboardSummary | null;
  /** Peran untuk sidebar. Sebelum data pertama tiba, dipakai `resident`. */
  role: "resident" | "distributor" | "admin";
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

/**
 * Satu sumber ringkasan dasbor untuk seluruh halaman di dalamnya.
 *
 * Sebelumnya setiap halaman dasbor memanggil `/dashboard` sendiri. Dengan
 * layout bersama, perpindahan antar-halaman di dalam dasbor tidak mengulang
 * permintaan yang sama, dan sidebar langsung tahu peran tanpa menunggu.
 *
 * Ringkasan disimpan per akun di perangkat (stale-while-revalidate): kunjungan
 * berikutnya melukis isi terakhir seketika, lalu memperbaruinya di latar
 * belakang. Salinan dihapus saat keluar.
 */
export function DashboardProvider({
  children,
  displayName,
}: {
  children: React.ReactNode;
  displayName: string;
}) {
  const { t } = useT();
  const { session, ready } = useAuthState();
  const token = session?.access_token ?? null;
  const userId = session?.user.id;

  const [summary, setSummary] = useState<DashboardSummary | null>(() =>
    readCachedDashboard(userId),
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  // Sesi terbaca beberapa milidetik setelah mount; salinan baru bisa dicocokkan
  // ke akun pada render berikutnya.
  useEffect(() => {
    const cached = readCachedDashboard(userId);
    if (cached) setSummary(cached);
  }, [userId]);

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    fetchDashboard(token)
      .then((next) => {
        if (!active) return;
        setSummary(next);
        setError(null);
        writeCachedDashboard(next);
        writeNameCookie(next.user.displayName);
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause instanceof ApiError ? cause.message : t("common.loadFailed"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, token, t, reloadKey]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      summary,
      role: summary?.role ?? "resident",
      loading,
      error,
      refresh: () => setReloadKey((key) => key + 1),
    }),
    [summary, loading, error],
  );

  // `displayName` hanya dipakai sebagai penanda: provider tidak merender apa pun
  // sendiri, jadi nilainya dipakai pemanggil untuk kerangka.
  void displayName;

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const value = useContext(DashboardContext);
  if (!value) throw new Error("useDashboard harus dipakai di dalam DashboardProvider");
  return value;
}

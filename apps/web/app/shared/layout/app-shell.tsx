import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import { usePendingClaim } from "~/features/donate/pending-claim";
import { OfflineIndicator } from "~/features/offline/indicator";
import { useOfflineSync } from "~/features/offline/use-offline-sync";
import { useAuthState } from "~/features/auth/session";
import { useT } from "~/i18n";
import { ToastProvider } from "~/shared/ui/toast";
import { BottomBar } from "./bottom-bar";
import { Footer } from "./footer";
import { Navbar } from "./navbar";

/**
 * Kerangka semua halaman: navbar, indikator antrean offline, konten, footer, dan
 * navigasi bawah di ponsel untuk pengguna login.
 *
 * `fullBleed` dipakai landing: bagian-bagiannya punya latar dan lebar sendiri,
 * jadi `main` tidak boleh membungkusnya dengan padding dan lebar maksimum.
 */
export function AppShell({
  children,
  fullBleed = false,
  back = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
  /** Tampilkan tombol kembali di navbar. Dipakai semua halaman detail. */
  back?: boolean;
}) {
  const { t } = useT();
  const { session } = useAuthState();
  // Klaim donasi tamu dijalankan di layout supaya berlaku untuk login lewat
  // email maupun Google, di halaman mana pun pengguna mendarat.
  usePendingClaim();
  // Sinkronisasi antrean offline dipasang di layout supaya berjalan di halaman
  // mana pun, bukan hanya saat pengguna membuka halaman unggah.
  const offline = useOfflineSync();
  const location = useLocation();
  const [announced, setAnnounced] = useState(false);

  // Setiap perpindahan halaman mengembalikan fokus ke konten, kecuali pada
  // kunjungan pertama — memindahkan fokus saat halaman baru dimuat membuat
  // pembaca layar membacakan ulang dari tengah.
  useEffect(() => {
    if (!announced) {
      setAnnounced(true);
      return;
    }
    document.getElementById("konten")?.focus();
  }, [location.pathname, announced]);

  return (
    <ToastProvider>
      <div id="atas" className="flex min-h-dvh flex-col">
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-[var(--radius-md)] focus:bg-surface focus:px-4 focus:py-2 focus:text-[14px] focus:font-semibold focus:text-ink"
        >
          {t("landing.skipToContent")}
        </a>

        <Navbar signedIn={Boolean(session)} back={back} />

        <OfflineIndicator
          pending={offline.pending}
          failed={offline.failed}
          syncing={offline.syncing}
          online={offline.online}
          onSync={() => void offline.syncNow()}
        />

        <main
          id="konten"
          tabIndex={-1}
          className={
            fullBleed
              ? "flex-1 focus:outline-none"
              : // Navbar mengambang bersifat `fixed`, jadi konten butuh jarak atas
                // sendiri; tanpa ini judul halaman tertutup kaca navbar.
                "mx-auto w-full max-w-[var(--w-content)] flex-1 px-4 pb-10 pt-24 focus:outline-none lg:px-8 lg:pt-28"
          }
        >
          {children}
        </main>

        <Footer signedIn={Boolean(session)} />

        {/*
          Ruang bawah supaya konten terakhir tidak tertutup bottom bar.
          Tingginya harus sama dengan tinggi bar **termasuk** safe area: kalau
          hanya `h-14` dengan padding di dalamnya, di iPhone ruang aman 34 px
          memakan jatah itu dan sisa 22 px membuat baris terakhir tetap
          tertutup.
        */}
        {session && (
          <div aria-hidden className="h-[calc(3.5rem+env(safe-area-inset-bottom))] lg:hidden" />
        )}
      </div>

      {session && <BottomBar />}
    </ToastProvider>
  );
}

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { Session } from "@supabase/supabase-js";

import { clearDashboardCache } from "~/features/dashboard/api";
import { isSupabaseConfigured } from "~/shared/lib/env";
import { clearNameCookie } from "~/shared/lib/identity";
import { getSupabaseBrowserClient } from "~/shared/lib/supabase";

/**
 * Sesi Supabase untuk komponen client, tanpa memaksa navigasi.
 * `ready=false` berarti sesi masih dibaca dari storage.
 */
export function useAuthState() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setReady(true);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return { session, ready, token: session?.access_token ?? null };
}

/**
 * Penanda keluar yang disengaja.
 *
 * Tanpa ini ada dua navigasi yang berlomba saat pengguna menekan Keluar:
 * `useSignOut` mengarahkan ke beranda, dan penjaga halaman (`useSession`)
 * melihat sesi kosong lalu mengarahkan ke `/masuk`. Yang terakhir menang, dan
 * pengguna yang baru keluar malah disambut formulir masuk — terasa seperti
 * logout gagal.
 *
 * Modul-level, bukan state React: nilainya harus terbaca oleh hook lain pada
 * render yang sama, sebelum state sempat mengalir.
 */
let intentionalSignOut = false;

/**
 * Selama keluar berlangsung, penjaga halaman tidak boleh mengalihkan apa pun.
 * `intentionalSignOut` saja tidak cukup: penjaga bisa berjalan sebelum flag itu
 * terbaca pada render yang sama, sedangkan flag ini dibaca langsung di dalam
 * efek dengan urutan yang pasti.
 */
let signOutInFlight = false;

/**
 * Halaman yang butuh login: tanpa sesi → `/masuk`.
 * Dipakai halaman data, bukan halaman publik.
 */
export function useSession() {
  const navigate = useNavigate();
  const { session, ready } = useAuthState();

  useEffect(() => {
    if (ready && !session) {
      // Keluar yang disengaja sudah punya tujuannya sendiri (beranda), dan
      // selama proses keluar tidak ada navigasi yang boleh diambil alih.
      if (intentionalSignOut || signOutInFlight) return;
      navigate("/masuk", { replace: true });
    }
  }, [navigate, ready, session]);

  return { session, ready, token: session?.access_token ?? null };
}

/**
 * Halaman auth (`/masuk`, `/daftar`): pengguna yang sudah punya sesi langsung
 * diarahkan ke dasbor, supaya tidak ada dua kondisi login.
 *
 * `to` bisa diisi kalau pemanggil punya tujuan sendiri (`?next=`). Tanpa itu,
 * dasbor adalah tujuan bawaan — halaman publik yang baru saja mereka lihat
 * tidak perlu diulang setelah masuk.
 */
export function useRedirectIfAuthenticated(to = "/dashboard") {
  const navigate = useNavigate();
  const { session, ready } = useAuthState();

  useEffect(() => {
    if (ready && session) navigate(to, { replace: true });
  }, [navigate, ready, session, to]);

  return { ready };
}

/**
 * Keluar dari akun.
 *
 * `signOut()` Supabase menghapus sesi dari storage dan memberi tahu semua
 * pelanggan `onAuthStateChange`, jadi seluruh antarmuka kembali ke keadaan tamu
 * tanpa muat ulang. Setelah itu halaman diarahkan ke beranda dengan
 * `replace: true` supaya tombol Kembali tidak membuka halaman yang butuh sesi.
 *
 * `scope: "global"` mematikan sesi di semua perangkat, bukan hanya tab ini —
 * itu yang diharapkan dari tombol "Keluar".
 */
export function useSignOut() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    // Penanda dipasang **sebelum** `signOut()` dipanggil: pelanggan
    // `onAuthStateChange` menerima sesi kosong selama permintaan berjalan, dan
    // pada saat itulah penjaga halaman mengambil keputusan. Versi sebelumnya
    // memasangnya juga di sini, tetapi navigasinya kalah oleh penjaga karena
    // halaman dasbor memakai layout yang membaca sesi lebih awal.
    intentionalSignOut = true;
    signOutInFlight = true;
    // Data per akun di perangkat ini ikut dibersihkan: perangkat bersama tidak
    // boleh menampilkan ringkasan milik pengguna sebelumnya.
    clearDashboardCache();
    clearNameCookie();
    try {
      await getSupabaseBrowserClient().auth.signOut({ scope: "global" });
    } catch {
      // Sesi lokal sudah dibersihkan Supabase walau permintaan ke server gagal;
      // pengguna tetap harus keluar dari antarmuka ini.
    } finally {
      setBusy(false);
      // Dasbor memakai layout yang membaca sesi; kalau kita hanya menavigasi,
      // layout itu sempat melihat sesi kosong dan mengarahkan ke `/masuk`.
      // Karena itu keluar memakai muat ulang penuh ke beranda: keadaan klien
      // dibuang, dan tidak ada penjaga yang sempat menilai sesi kosong.
      window.location.replace("/");
    }
  }

  return { signOut, busy };
}

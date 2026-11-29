import { useEffect, useState } from "react";

/**
 * Menandai bagian halaman yang sedang dilihat, untuk navbar landing
 * (design.md §4.2 perilaku 3).
 *
 * Algoritmanya "bagian terakhir yang judulnya sudah melewati navbar", bukan
 * "bagian yang paling banyak terlihat". Versi IntersectionObserver memilih
 * bagian teratas yang masih bersinggungan, sehingga saat bagian baru masuk
 * layar penanda masih tertinggal di bagian sebelumnya — terlihat sebagai
 * kesalahan, bukan sebagai animasi.
 *
 * Satu listener `scroll` dengan `requestAnimationFrame` cukup: tidak ada
 * pekerjaan berat per frame, dan tidak ada observer yang perlu dibersihkan.
 */
export function useScrollSpy(ids: readonly string[], { offset = 96 }: { offset?: number } = {}) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      let current: string | null = null;

      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top - offset <= 0) current = id;
      }

      // Di dasar halaman bagian terakhir pasti aktif, walau judulnya belum
      // melewati navbar (bagian pendek di akhir dokumen).
      const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      if (atBottom) current = ids.at(-1) ?? current;

      // Di puncak halaman tidak ada bagian yang aktif: hero bukan salah satu
      // bagian bertaut, dan menandai yang terakhir terlihat sebagai aktif
      // membuat penanda salah sebelum pengguna menggulir sama sekali.
      if (window.scrollY < 80) current = null;

      setActive(current);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids, offset]);

  return active;
}

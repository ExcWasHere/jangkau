import { useEffect, useRef, useState } from "react";

/**
 * Memasang `data-in="true"` sekali saat elemen masuk viewport (design.md §3.5.3).
 *
 * Dipakai bersama kelas `.reveal` di `app.css`. Reveal hanya sekali: mengulang
 * animasi setiap kali pengguna menggulir balik membuat halaman terasa gelisah.
 *
 * Tanpa `IntersectionObserver` konten langsung ditandai terlihat, dan tanpa
 * JavaScript sama sekali `app.css` tidak berlaku karena `root.tsx` memasang
 * `<noscript><style>` yang menampilkan semua `.reveal`.
 */
export function useInView<T extends HTMLElement = HTMLDivElement>(options?: {
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}) {
  const { once = true, rootMargin = "0px 0px -10% 0px", threshold = 0.15 } = options ?? {};
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Browser tanpa IntersectionObserver: tampilkan langsung, jangan sembunyikan
    // konten yang seharusnya terbaca.
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, rootMargin, threshold]);

  return { ref, inView } as const;
}

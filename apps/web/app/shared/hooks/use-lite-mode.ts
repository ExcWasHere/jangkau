import { useEffect, useState } from "react";

/**
 * Status mode hemat (design.md §3.5.4).
 *
 * Kelas `lite` sudah dipasang skrip di `<head>` sebelum paint, karena keputusan
 * itu harus berlaku pada frame pertama (kalau tidak, animasi latar sempat
 * berjalan di perangkat yang seharusnya menghemat). Hook ini membaca hasilnya
 * untuk komponen yang perlu tahu, mis. arus laporan yang harus statis.
 */
export function useLiteMode(): boolean {
  const [lite, setLite] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLite(root.classList.contains("lite"));
    sync();

    // Perangkat bisa berubah status (mis. pengguna mematikan penghemat data).
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return lite;
}

/** `prefers-reduced-motion` sebagai state React, untuk animasi yang dikendalikan JS. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return reduced;
}

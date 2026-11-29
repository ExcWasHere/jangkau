import { useEffect, useRef, useState } from "react";

/**
 * Menghitung naik dari 0 ke `target` dengan `requestAnimationFrame`
 * (design.md §4.3.E: angka dukungan menghitung naik 700 ms).
 *
 * Sengaja tidak memakai animasi CSS: angkanya harus benar-benar berubah, bukan
 * sekadar terlihat bergerak. `prefers-reduced-motion` melompat langsung ke nilai
 * akhir, karena menghitung naik adalah hiasan, bukan informasi.
 */
export function useCountUp(target: number, { duration = 700, enabled = true } = {}) {
  const [value, setValue] = useState(enabled ? 0 : target);
  const frame = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setValue(target);
      return;
    }

    if (typeof requestAnimationFrame === "undefined") {
      setValue(target);
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      // Ease-out supaya angka cepat di awal lalu melambat di nilai akhir.
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };

    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration, enabled]);

  return value;
}

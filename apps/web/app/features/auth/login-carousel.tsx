import { useEffect, useState } from "react";

import { useT } from "~/i18n";
import { useLiteMode, useReducedMotion } from "~/shared/hooks/use-lite-mode";

const SLIDES = [
  { src: "/photos/posko-dapur-umum.webp", captionKey: "signIn.slideKitchen" },
  { src: "/photos/posko-logistik.webp", captionKey: "signIn.slideLogistics" },
  { src: "/photos/posko-sar.webp", captionKey: "signIn.slideRescue" },
] as const;

const ROTATE_MS = 6000;

/**
 * Panel foto halaman masuk (revisi #13).
 *
 * Tiga foto aksi kemanusiaan Indonesia berganti dengan crossfade lambat. Foto
 * dipakai sebagai konteks, bukan dekorasi: setiap slide punya keterangan satu
 * baris supaya pengunjung tahu apa yang dilihatnya.
 *
 * Gerak dimatikan pada `prefers-reduced-motion` dan mode hemat — di sana hanya
 * slide pertama yang tampil, tanpa timer.
 */
export function AuthCarousel() {
  const { t } = useT();
  const lite = useLiteMode();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const animate = !lite && !reduced;

  useEffect(() => {
    if (!animate) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [animate]);

  const current = SLIDES[index];

  return (
    <div aria-hidden className="relative hidden overflow-hidden lg:block">
      {SLIDES.map((slide, slideIndex) => (
        <img
          key={slide.src}
          src={slide.src}
          alt=""
          loading={slideIndex === 0 ? "eager" : "lazy"}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1400ms] ease-out ${
            slideIndex === index ? "scale-100 opacity-100" : "scale-105 opacity-0"
          }`}
        />
      ))}

      {/* Gradien bawah: tempat keterangan, dan penyatu dengan panel form. */}
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/35 to-canvas/10" />
      <div className="absolute inset-y-0 right-0 w-px bg-line" />

      <div className="absolute inset-x-0 bottom-0 p-10">
        <p className="max-w-[30ch] text-[15px] leading-relaxed text-ink/90">{t(current.captionKey)}</p>
        <div className="mt-4 flex items-center gap-2">
          {SLIDES.map((slide, slideIndex) => (
            <span
              key={slide.src}
              className={`h-1 rounded-full transition-all duration-500 ${
                slideIndex === index ? "w-8 bg-brand" : "w-4 bg-ink/25"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

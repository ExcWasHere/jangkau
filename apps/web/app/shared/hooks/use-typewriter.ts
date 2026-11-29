import { useEffect, useState } from "react";

/**
 * Mengetik teks huruf demi huruf untuk layar pembuka halaman masuk
 * (design.md §4.5). Mengembalikan potongan yang sudah tampil dan status selesai.
 *
 * `enabled: false` langsung menampilkan teks penuh — dipakai untuk
 * `prefers-reduced-motion` dan mode hemat, yang tidak boleh menunggu 1,7 detik
 * sebelum bisa mengisi form.
 */
export function useTypewriter(
  text: string,
  { speed = 70, delay = 0, enabled = true }: { speed?: number; delay?: number; enabled?: boolean } = {},
) {
  const [count, setCount] = useState(enabled ? 0 : text.length);

  useEffect(() => {
    if (!enabled) {
      setCount(text.length);
      return;
    }

    let index = 0;
    // `window.setTimeout` mengembalikan `number`, jadi tipenya tidak bergantung
    // pada tipe timer Node yang ikut terpasang di proyek ini.
    let timer: number;

    const tick = () => {
      index += 1;
      setCount(index);
      if (index < text.length) timer = window.setTimeout(tick, speed);
    };

    timer = window.setTimeout(tick, delay);
    return () => window.clearTimeout(timer);
  }, [text, speed, delay, enabled]);

  return { shown: text.slice(0, count), done: count >= text.length };
}

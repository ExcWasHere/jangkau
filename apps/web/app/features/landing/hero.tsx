import type { FeedItem } from "~/features/feed/api";
import { useAuthState } from "~/features/auth/session";
import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { ButtonLink } from "~/shared/ui/button";
import { Megamendung } from "~/shared/ui/megamendung";
import { ReportStream } from "./report-stream";

/**
 * A. Hero (design.md §4.3.A).
 *
 * Teks hero adalah elemen LCP, jadi tidak ada gambar besar di atas lipatan:
 * arus laporan memakai foto `loading="lazy"` dan `fetchpriority="low"`.
 *
 * Urutan muncul satu kali: judul baris 1, baris 2, penjelasan, tombol, arus
 * laporan — total di bawah 900 ms. Tanpa JavaScript semuanya langsung terlihat
 * karena `.reveal` hanya disembunyikan saat `html[data-js="on"]`.
 */
export function Hero({ items, locale = "id-ID" }: { items: FeedItem[]; locale?: string }) {
  const { t } = useT();
  const { session } = useAuthState();
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <section id="apa-itu" className="relative overflow-hidden">
      <Megamendung opacity={0.08} size={260} drift fade className="absolute inset-0 -z-10" />

      <div
        ref={ref}
        className="mx-auto grid w-full max-w-[var(--w-content)] gap-10 px-4 pb-16 pt-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:gap-16 lg:px-8 lg:pb-24 lg:pt-20"
      >
        <div>
          <h1 className="text-[clamp(2.25rem,1.4rem+3.6vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
            <span className="reveal block" data-in={inView}>
              {t("landing.heroTitle1")}
            </span>
            <span className="reveal block text-brand-text" data-in={inView} style={{ "--i": 1 } as React.CSSProperties}>
              {t("landing.heroTitle2")}
            </span>
          </h1>

          <p
            className="reveal mt-5 max-w-[52ch] text-[16px] leading-relaxed text-muted"
            data-in={inView}
            style={{ "--i": 2 } as React.CSSProperties}
          >
            {t("landing.heroSub")}
          </p>

          <div
            className="reveal mt-7 flex flex-wrap items-center gap-3"
            data-in={inView}
            style={{ "--i": 3 } as React.CSSProperties}
          >
            {/*
              Satu merah per layar, dan isinya menyesuaikan sesi: menawarkan
              "Masuk" kepada orang yang sudah masuk adalah jalan buntu kecil
              yang membuat pengguna ragu apakah sesinya benar.
            */}
            <ButtonLink to={session ? "/unggah" : "/masuk"} size="lg">
              {session ? t("nav.upload") : t("landing.heroCta")}
            </ButtonLink>
            <a
              href="#semua"
              className="inline-flex h-12 items-center px-2 text-[15px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {t("landing.heroSecondary")}
            </a>
          </div>

          {/* Definisi tiga simpul: alur produk dalam satu baris, tanpa panah teks. */}
          <ol
            className="reveal mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-muted"
            data-in={inView}
            style={{ "--i": 4 } as React.CSSProperties}
          >
            {[t("landing.heroFlow1"), t("landing.heroFlow2"), t("landing.heroFlow3")].map((label, index) => (
              <li key={label} className="flex items-center gap-3">
                {index > 0 && <span aria-hidden className="h-px w-6 bg-line-strong" />}
                <span className="font-medium text-ink">{label}</span>
              </li>
            ))}
          </ol>
        </div>

        <div
          className="reveal"
          data-in={inView}
          style={{ "--i": 5 } as React.CSSProperties}
        >
          <ReportStream items={items} locale={locale} />
        </div>
      </div>
    </section>
  );
}

import { useAuthState } from "~/features/auth/session";
import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { ButtonLink } from "~/shared/ui/button";

/**
 * A. Hero (design.md §4.3.A, revisi: latar foto penuh).
 *
 * Foto bencana Indonesia dipakai sebagai latar penuh — seperti halaman depan
 * layanan streaming: satu gambar besar, judul di atasnya, dua aksi. Foto adalah
 * bukti, jadi ia yang mengisi layar, bukan kartu-kartu kecil.
 *
 * Teks tetap elemen LCP: foto dimuat `fetchpriority="high"` tetapi tidak
 * memblokir teks, dan judul dirender langsung (bukan setelah JS). Lapisan gelap
 * (`scrim-hero`) wajib — tanpa itu judul putih di atas langit tidak pernah
 * mencapai kontras minimum.
 */
export function Hero() {
  const { t } = useT();
  const { session } = useAuthState();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0 });

  return (
    <section id="apa-itu" className="relative isolate overflow-hidden">
      <img
        src="/photos/hero-erupsi.webp"
        alt=""
        aria-hidden
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div aria-hidden className="scrim-hero absolute inset-0" />

      <div
        ref={ref}
        className="relative mx-auto flex min-h-[86svh] w-full max-w-[var(--w-content)] flex-col justify-end px-4 pb-16 pt-32 sm:min-h-[92svh] lg:px-8 lg:pb-24"
      >
        <h1 className="max-w-[20ch] text-[clamp(2.5rem,1.2rem+5.4vw,5rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
          <span className="reveal block" data-in={inView}>
            {t("landing.heroTitle1")}
          </span>
          <span
            className="reveal block text-brand"
            data-in={inView}
            style={{ "--i": 1 } as React.CSSProperties}
          >
            {t("landing.heroTitle2")}
          </span>
        </h1>

        <p
          className="reveal mt-5 max-w-[54ch] text-[16px] leading-relaxed text-ink/85 sm:text-[17px]"
          data-in={inView}
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {t("landing.heroSub")}
        </p>

        <div
          className="reveal mt-8 flex flex-wrap items-center gap-3"
          data-in={inView}
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <ButtonLink to={session ? "/dashboard/unggah" : "/masuk"} size="lg" className="group">
            {session ? t("nav.upload") : t("landing.heroCta")}
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-4 w-4 transition-transform duration-[var(--t-fast)] group-hover:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 12h13M13 6l6 6-6 6" />
            </svg>
          </ButtonLink>

          <a
            href="#semua"
            className="glass inline-flex h-12 items-center rounded-[var(--radius-md)] px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-surface-2/70"
          >
            {t("landing.heroSecondary")}
          </a>
        </div>
      </div>
    </section>
  );
}

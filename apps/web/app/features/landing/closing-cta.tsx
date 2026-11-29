import { useT } from "~/i18n";
import { ButtonLink } from "~/shared/ui/button";
import { Megamendung } from "~/shared/ui/megamendung";

/**
 * H. Penutup (design.md §4.3.H).
 *
 * Satu panel lebar dengan motif 0,08, satu tombol Masuk. Catatan jujur tentang
 * data sintetis dan mode simulasi selalu tampil — bukan sesuatu yang bisa
 * disembunyikan tim pemasaran, karena aturan lomba memintanya terbuka.
 */
export function ClosingCta() {
  const { t } = useT();

  return (
    <section id="mulai" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <Megamendung
          opacity={0.08}
          size={260}
          className="rounded-[var(--radius-xl)] border border-line bg-surface px-6 py-14 text-center lg:px-16"
        >
          <h2 className="mx-auto max-w-[24ch] text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]">
            {t("landing.ctaTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-muted">
            {t("landing.ctaSub")}
          </p>
          <div className="mt-8 flex justify-center">
            <ButtonLink to="/masuk" size="lg" className="group">
              {t("landing.heroCta")}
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
          </div>
        </Megamendung>
      </div>
    </section>
  );
}

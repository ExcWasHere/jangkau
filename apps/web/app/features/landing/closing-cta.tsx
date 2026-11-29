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
          <div className="mt-7 flex justify-center">
            <ButtonLink to="/masuk" size="lg">
              {t("landing.heroCta")}
            </ButtonLink>
          </div>
          <p className="mx-auto mt-8 max-w-[56ch] text-[12px] leading-relaxed text-subtle">
            {t("landing.ctaNote")}
          </p>
        </Megamendung>
      </div>
    </section>
  );
}

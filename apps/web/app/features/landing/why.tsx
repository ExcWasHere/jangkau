import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { Megamendung } from "~/shared/ui/megamendung";

/** Judul section: `h2` display, sentence case, tanpa label kecil di atasnya. */
export function SectionHeading({
  id,
  title,
  sub,
}: {
  id?: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-8 max-w-[46ch]">
      <h2
        id={id}
        className="text-[clamp(1.5rem,1.2rem+1.1vw,2rem)] font-bold leading-tight tracking-[-0.02em]"
      >
        {title}
      </h2>
      {sub && <p className="mt-3 text-[15px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

/**
 * B. Kenapa Jangkau (design.md §4.3.B).
 *
 * Empat pasangan "Sekarang" dan "Dengan Jangkau" — isinya memang perbandingan,
 * jadi bentuknya kolom, bukan daftar fitur. Garis pemisah tergambar sekali saat
 * bagian masuk layar (`scaleY`, 600 ms).
 */
export function WhySection() {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>();

  const pairs = [
    { now: t("landing.why1Now"), with: t("landing.why1With") },
    { now: t("landing.why2Now"), with: t("landing.why2With") },
    { now: t("landing.why3Now"), with: t("landing.why3With") },
    { now: t("landing.why4Now"), with: t("landing.why4With") },
  ];

  return (
    <section id="kenapa" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-16">
          <div className="relative">
            <Megamendung opacity={0.04} size={260} className="absolute inset-0 -z-10" />
            <SectionHeading title={t("landing.whyTitle")} />
          </div>

          <div ref={ref} className="flex flex-col">
            <div className="grid grid-cols-2 gap-4 pb-2 text-[12px] font-semibold text-subtle">
              <span>{t("landing.whyNow")}</span>
              <span className="text-brand-text">{t("landing.whyWith")}</span>
            </div>

            <div className="relative">
              {/* Garis pembanding: tergambar sekali dari atas ke bawah. */}
              <span
                aria-hidden
                className="absolute left-1/2 top-0 hidden h-full w-px origin-top bg-brand transition-transform duration-[var(--t-slow)] sm:block"
                style={{ transform: inView ? "scaleY(1)" : "scaleY(0)" }}
              />
              <ul className="flex flex-col divide-y divide-line">
                {pairs.map((pair, index) => (
                  <li
                    key={pair.now}
                    className="reveal grid grid-cols-1 gap-2 py-4 sm:grid-cols-2 sm:gap-6"
                    data-in={inView}
                    style={{ "--i": index } as React.CSSProperties}
                  >
                    <div>
                      <span className="mb-1 block text-[12px] font-semibold tracking-wide text-subtle uppercase sm:hidden">
                        {t("landing.whyNow")}
                      </span>
                      <p className="text-[14px] leading-relaxed text-muted">{pair.now}</p>
                    </div>
                    <div className="sm:pl-6">
                      <span className="mb-1 block text-[12px] font-semibold tracking-wide text-brand-text uppercase sm:hidden">
                        {t("landing.whyWith")}
                      </span>
                      <p className="text-[14px] leading-relaxed text-ink">{pair.with}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

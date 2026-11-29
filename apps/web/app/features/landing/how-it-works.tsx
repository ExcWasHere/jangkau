import { useState } from "react";

import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { SectionHeading } from "./why";

/**
 * D. Cara pakai (design.md §4.3.D).
 *
 * Dua jalur dalam tab karena produk ini punya dua tipe akun. Penomoran dipakai
 * karena isinya memang urutan. Pindah tab memakai `role="tablist"` dengan panah
 * kiri/kanan, dan garis penghubung terisi mengikuti posisi langkah — di desktop
 * horizontal, di ponsel vertikal.
 */
export function HowItWorksSection() {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>();
  const [tab, setTab] = useState<"resident" | "distributor">("resident");

  const resident = [
    t("landing.howResident1"),
    t("landing.howResident2"),
    t("landing.howResident3"),
    t("landing.howResident4"),
  ];
  const distributor = [
    t("landing.howDistributor1"),
    t("landing.howDistributor2"),
    t("landing.howDistributor3"),
    t("landing.howDistributor4"),
  ];

  const steps = tab === "resident" ? resident : distributor;

  return (
    <section id="cara-pakai" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <SectionHeading title={t("landing.howTitle")} />

        <div ref={ref} className="flex flex-col gap-8">
          <div role="tablist" aria-label={t("landing.howTitle")} className="flex flex-wrap gap-1 border-b border-line">
            {(
              [
                { id: "resident", label: t("landing.howTabResident") },
                { id: "distributor", label: t("landing.howTabDistributor") },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls={`panel-${item.id}`}
                tabIndex={tab === item.id ? 0 : -1}
                onClick={() => setTab(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    setTab((current) => (current === "resident" ? "distributor" : "resident"));
                  }
                }}
                className={`-mb-px border-b-2 px-4 py-3 text-[14px] font-semibold transition-colors ${
                  tab === item.id
                    ? "border-brand text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <ol
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {/* Garis penghubung: horizontal di desktop, vertikal di ponsel. */}
            <span
              aria-hidden
              className="absolute left-4 top-0 hidden h-full w-px origin-top bg-line-strong transition-transform duration-[var(--t-slow)] sm:block lg:left-0 lg:top-5 lg:h-px lg:w-full lg:origin-left"
              style={{ transform: inView ? "scale(1)" : "scale(0)" }}
            />
            {steps.map((step, index) => (
              <li
                key={step}
                className="reveal relative flex gap-4 lg:flex-col lg:gap-3"
                data-in={inView}
                style={{ "--i": index } as React.CSSProperties}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-canvas text-[14px] font-bold tabular-nums text-ink">
                  {index + 1}
                </span>
                <p className="text-[14px] leading-relaxed text-muted lg:max-w-[28ch] lg:bg-canvas lg:pt-2">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

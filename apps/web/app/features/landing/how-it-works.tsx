import { useState } from "react";

import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { SectionHeading } from "./why";

/**
 * D. Cara pakai (design.md §4.3.D, revisi).
 *
 * Dua jalur dalam tab karena produk ini punya dua tipe akun. Garis penghubung
 * tumbuh dari kiri ke kanan sekali saat bagian masuk layar, lalu tiap langkah
 * masuk berurutan — gerak yang menjelaskan urutan, bukan menghias.
 *
 * Pindah tab memakai `role="tablist"` dengan panah kiri/kanan; isi berganti
 * dengan fade pendek supaya tidak terasa seperti memuat ulang.
 */
export function HowItWorksSection({ thresholdLikes }: { thresholdLikes: number }) {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.25 });
  const [tab, setTab] = useState<"resident" | "distributor">("resident");

  const resident = [
    { title: t("landing.stepResident1"), hint: t("landing.stepHintResident1"), icon: "M12 5v14M5 12h14" },
    { title: t("landing.stepResident2"), hint: t("landing.stepHintResident2"), icon: "M4 7h7v10H4zM13 7h7v10h-7z" },
    {
      title: t("landing.stepResident3"),
      hint: t("landing.stepHintResident3", { n: thresholdLikes }),
      icon: "M12 20s-7-4.4-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.6-7 9-7 9z",
    },
    { title: t("landing.stepResident4"), hint: t("landing.stepHintResident4"), icon: "M4 6h16v12H4zM8 15h4" },
  ];

  const distributor = [
    {
      title: t("landing.stepDistributor1"),
      hint: t("landing.stepHintDistributor1"),
      icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
    },
    { title: t("landing.stepDistributor2"), hint: t("landing.stepHintDistributor2"), icon: "M5 12l4 4 10-10" },
    { title: t("landing.stepDistributor3"), hint: t("landing.stepHintDistributor3"), icon: "M4 19V9M10 19V5M16 19v-7M22 19H2" },
    { title: t("landing.stepDistributor4"), hint: t("landing.stepHintDistributor4"), icon: "M3 8l9-5 9 5v9l-9 5-9-5z" },
  ];

  const steps = tab === "resident" ? resident : distributor;

  return (
    <section id="cara-pakai" className="relative">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-20 lg:px-8 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading title={t("landing.howTitle")} sub={t("landing.howSub")} />

          <div
            role="tablist"
            aria-label={t("landing.howTitle")}
            className="mb-8 inline-flex rounded-full border border-line bg-surface/60 p-1"
          >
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
                className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  tab === item.id ? "bg-brand text-[var(--color-brand-fg)]" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={ref} className="relative">
          {/* Garis penghubung: tumbuh sekali, di belakang lingkaran nomor. */}
          <span
            aria-hidden
            className="grow-line absolute left-6 right-6 top-7 hidden h-px bg-gradient-to-r from-brand via-brand to-line-strong sm:block"
            data-in={inView}
          />

          <ol
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4"
          >
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="group relative flex gap-4 sm:flex-col sm:gap-4"
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <span
                  className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border bg-canvas transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand ${
                    inView ? "border-brand/70" : "border-line-strong"
                  }`}
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="h-6 w-6 text-brand-text"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={step.icon} />
                  </svg>
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[12px] font-bold tabular-nums text-[var(--color-brand-fg)]">
                    {index + 1}
                  </span>
                </span>

                <div className="min-w-0 pt-1 sm:pt-0">
                  <p className="text-[15px] font-semibold leading-snug text-ink">{step.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.hint}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { Badge } from "~/shared/ui/badge";
import { SectionHeading } from "./why";

/**
 * C. Fitur (design.md §4.3.C) — bento, bukan grid seragam.
 *
 * Enam kartu dengan ukuran berbeda supaya fitur utama terbaca lebih dulu.
 * Lencana **Simulasi** dan **Segera** wajib tampil selama fiturnya belum nyata;
 * aturan lomba melarang fitur rencana tampil seolah sudah selesai.
 *
 * Catatan: "Lapor tanpa sinyal" sudah berjalan (antrean IndexedDB), jadi kartu
 * itu tidak memakai lencana Segera — berbeda dari draf dokumen, dan sengaja.
 */
const LAYOUT = [
  "sm:col-span-2 lg:col-span-3 lg:row-span-2",
  "lg:col-span-2",
  "lg:col-span-2",
  "sm:col-span-2 lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-2",
] as const;

export function FeaturesSection({ thresholdLikes }: { thresholdLikes: number }) {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>();

  const features = [
    {
      title: t("landing.feature1Title"),
      body: t("landing.feature1Body"),
      badge: null,
      icon: "M4 6h7v12H4zM13 6h7v7h-7z",
    },
    {
      title: t("landing.feature2Title"),
      body: t("landing.feature2Body", { n: thresholdLikes }),
      badge: null,
      icon: "M4 19V9M10 19V5M16 19v-7M22 19H2",
    },
    {
      title: t("landing.feature3Title"),
      body: t("landing.feature3Body"),
      badge: null,
      icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
    },
    {
      title: t("landing.feature4Title"),
      body: t("landing.feature4Body"),
      badge: t("landing.badgeSimulated"),
      icon: "M3 6h18v12H3zM3 10h18M7 15h4",
    },
    {
      title: t("landing.feature5Title"),
      body: t("landing.feature5Body"),
      badge: t("landing.badgeSimulated"),
      icon: "M4 7h6v6H4zM14 11h6v6h-6zM10 10h4v4",
    },
    {
      title: t("landing.feature6Title"),
      body: t("landing.feature6Body"),
      badge: null,
      icon: "M5 12a7 7 0 0114 0M8.5 15a3.5 3.5 0 017 0M12 19h.01",
    },
  ];

  return (
    <section id="fitur" className="border-t border-line">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-16 lg:px-8 lg:py-24">
        <SectionHeading title={t("landing.featuresTitle")} />

        <div ref={ref} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className={`reveal flex flex-col rounded-[var(--radius-lg)] border border-line bg-surface p-5 transition-colors hover:border-line-strong ${LAYOUT[index]}`}
              data-in={inView}
              style={{ "--i": index } as React.CSSProperties}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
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
                  <path d={feature.icon} />
                </svg>
                {feature.badge && <Badge tone="simulated">{feature.badge}</Badge>}
              </div>
              <h3 className="text-[16px] font-semibold leading-snug text-ink">{feature.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{feature.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

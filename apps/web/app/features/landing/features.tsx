import { useT } from "~/i18n";
import { useInView } from "~/shared/hooks/use-in-view";
import { Badge } from "~/shared/ui/badge";
import { SectionHeading } from "./why";

/**
 * C. Fitur (design.md §4.3.C, revisi).
 *
 * Versi kotak-bento diganti daftar editorial: satu kolom judul yang menempel,
 * satu kolom daftar dengan garis rambut. Cara ini dipakai halaman produk
 * perusahaan besar karena memindai enam fitur jauh lebih cepat daripada enam
 * kotak bersaing — dan tanpa kotak, tidak ada yang terasa seperti dasbor.
 *
 * Lencana **Simulasi** tetap wajib pada fitur uang yang belum nyata. Fitur
 * "Lapor tanpa sinyal" tidak memakai lencana Segera karena sudah berjalan.
 */
const LAYOUT = [
  { span: "lg:col-span-7", icon: "M4 6h7v12H4zM13 6h7v7h-7z" },
  { span: "lg:col-span-5", icon: "M4 19V9M10 19V5M16 19v-7M22 19H2" },
  { span: "lg:col-span-5", icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6" },
  { span: "lg:col-span-7", icon: "M3 6h18v12H3zM3 10h18M7 15h4" },
] as const;

export function FeaturesSection({ thresholdLikes }: { thresholdLikes: number }) {
  const { t } = useT();
  const { ref, inView } = useInView<HTMLDivElement>();

  const features = [
    {
      title: t("landing.feature1Title"),
      body: t("landing.feature1Body"),
      badge: null as string | null,
    },
    {
      title: t("landing.feature2Title"),
      body: t("landing.feature2Body", { n: thresholdLikes }),
      badge: null,
    },
    { title: t("landing.feature3Title"), body: t("landing.feature3Body"), badge: null },
    {
      title: t("landing.feature4Title"),
      body: t("landing.feature4Body"),
      badge: t("landing.badgeSimulated"),
    },
    {
      title: t("landing.feature5Title"),
      body: t("landing.feature5Body"),
      badge: t("landing.badgeSimulated"),
    },
    { title: t("landing.feature6Title"), body: t("landing.feature6Body"), badge: null },
  ];

  return (
    <section id="fitur" className="relative">
      <div className="mx-auto w-full max-w-[var(--w-content)] px-4 py-20 lg:px-8 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-20">
          {/*
            Tidak `sticky`: di landing hanya navbar yang boleh mengikuti gulir.
            Judul yang menempel sambil daftar bergulir membuat dua kolom terasa
            terpisah, dan pada layar pendek ia menutupi daftar di bawahnya.
          */}
          <div>
            <SectionHeading title={t("landing.featuresTitle")} />
            <p className="max-w-[34ch] text-[14px] leading-relaxed text-muted">
              {t("landing.featureNote")}
            </p>
          </div>

          <div ref={ref} className="flex flex-col">
            {features.map((feature, index) => {
              const icon = LAYOUT[index % LAYOUT.length];
              return (
                <article
                  key={feature.title}
                  className="reveal group relative flex gap-5 border-t border-line py-6 transition-colors last:border-b hover:border-line-strong lg:gap-7 lg:py-7"
                  data-in={inView}
                  style={{ "--i": index } as React.CSSProperties}
                >
                  {/* Garis aksen yang tumbuh saat hover: penanda, bukan hiasan. */}
                  <span
                    aria-hidden
                    className="absolute left-0 top-0 h-px w-full origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100"
                  />
                  <span className="w-8 shrink-0 pt-0.5 text-[13px] font-bold tabular-nums text-subtle">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        className="h-5 w-5 text-brand-text"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d={icon.icon} />
                      </svg>
                      <h3 className="text-[17px] font-semibold leading-snug text-ink">
                        {feature.title}
                      </h3>
                      {feature.badge && <Badge tone="simulated">{feature.badge}</Badge>}
                    </div>
                    <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-muted">
                      {feature.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

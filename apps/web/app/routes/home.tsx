import type { Route } from "./+types/home";

import { fetchFeed, fetchLeaderboard, fetchPantau } from "~/features/feed/api";
import { AllReportsSection } from "~/features/landing/all-reports";
import { ClosingCta } from "~/features/landing/closing-cta";
import { FeaturesSection } from "~/features/landing/features";
import { Hero } from "~/features/landing/hero";
import { HowItWorksSection } from "~/features/landing/how-it-works";
import { LeaderboardSection } from "~/features/landing/leaderboard-section";
import { MonitorSection } from "~/features/landing/monitor-section";
import { WhySection } from "~/features/landing/why";
import { useAuthState } from "~/features/auth/session";
import { useMe } from "~/features/auth/use-me";
import { INTL_LOCALE } from "~/i18n/config";
import { translatorFromMatches, useT } from "~/i18n";
import { AppShell } from "~/shared/layout/app-shell";
import { ButtonLink } from "~/shared/ui/button";
import { Megamendung } from "~/shared/ui/megamendung";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [
    { title: t("meta.homeTitle") },
    { name: "description", content: t("meta.homeDescription") },
  ];
}

/**
 * Landing (design.md §4.3) — sembilan bagian berurutan.
 *
 * Semua data diambil paralel dalam satu panggilan supaya LCP tidak menunggu
 * tiga permintaan berurutan (§10.3). Halaman pertama bagian G ikut di sini;
 * sisanya dimuat kursor saat pengguna menggulir.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const requested = url.searchParams.get("section");
  const section =
    requested === "leaderboard" || requested === "pantau" || requested === "terbaru" ? requested : "all";

  const [feed, board, monitor] = await Promise.all([
    fetchFeed({ section, limit: 12 }),
    fetchLeaderboard(10),
    fetchPantau(6),
  ]);

  return {
    section,
    feed: feed.items,
    nextCursor: feed.nextCursor,
    leaderboard: board.items,
    pantau: monitor.items,
    thresholdLikes: board.thresholdLikes,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { t, locale } = useT();
  const { me } = useMe();
  const { session } = useAuthState();
  const intl = INTL_LOCALE[locale];
  const { section, feed, nextCursor, leaderboard, pantau, thresholdLikes } = loaderData;

  return (
    <AppShell fullBleed>
      <Hero />

      {/*
        Motif megamendung membungkus seluruh isi landing (revisi #9), bukan
        hanya beberapa section: satu lapisan di belakang konten, opacity rendah,
        tanpa gerak. Area form, tabel, dan paragraf panjang tetap dilarang.
      */}
      <Megamendung opacity={0.05} size={320} className="relative">
        {/*
          Pengguna yang sudah login tidak perlu diyakinkan lagi: B, C, dan D
          dilipat menjadi satu pita sambutan, lalu langsung ke data.
        */}
        {session ? (
          <section className="border-y border-line bg-surface/60">
            <div className="mx-auto flex min-h-24 w-full max-w-[var(--w-content)] flex-wrap items-center gap-4 px-4 py-4 lg:px-8">
              <p className="text-[16px] font-semibold text-ink">
                {t("landing.welcomeBack", { name: me?.displayName ?? t("nav.account") })}
              </p>
              <div className="ml-auto flex items-center gap-3">
                <ButtonLink to="/dashboard/unggah" size="md">
                  {t("nav.upload")}
                </ButtonLink>
                <ButtonLink to="/cari" variant="secondary" size="md">
                  {t("landing.allTitle")}
                </ButtonLink>
              </div>
            </div>
          </section>
        ) : (
          <>
            <WhySection />
            <FeaturesSection thresholdLikes={thresholdLikes} />
            <HowItWorksSection thresholdLikes={thresholdLikes} />
          </>
        )}

        <LeaderboardSection items={leaderboard} thresholdLikes={thresholdLikes} locale={intl} />
        <MonitorSection items={pantau} locale={intl} />
        <AllReportsSection
          initialItems={feed}
          initialCursor={nextCursor}
          section={section}
          locale={intl}
        />
        <ClosingCta />
      </Megamendung>
    </AppShell>
  );
}

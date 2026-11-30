import { Link } from "react-router";
import type { Route } from "./+types/dashboard";

import type { DistributorLabel } from "@jangkau/shared";

import { useDashboard } from "~/features/dashboard/context";
import { translatorFromMatches, useT, type DictKey } from "~/i18n";
import { INTL_LOCALE } from "~/i18n/config";
import { formatNumber, formatRupiah, relativeTime } from "~/shared/lib/format";
import { Badge } from "~/shared/ui/badge";

export function meta({ matches }: Route.MetaArgs) {
  const t = translatorFromMatches(matches);
  return [{ title: `${t("dash.title")} — ${t("meta.eventTitleSuffix")}` }];
}

const LABEL_KEYS: Record<DistributorLabel, DictKey> = {
  organization: "auth.labelOrganization",
  volunteer: "auth.labelVolunteer",
  creator: "auth.labelCreator",
};

const VERIFICATION_KEYS: Record<string, DictKey> = {
  unverified: "account.verificationUnverified",
  pending: "account.verificationPending",
  verified: "account.verificationVerified",
  rejected: "account.verificationRejected",
  suspended: "account.verificationSuspended",
};

const ASSIGNMENT_KEYS: Record<string, DictKey> = {
  applied: "dashboard.assignmentApplied",
  approved: "dashboard.assignmentApproved",
  rejected: "dashboard.assignmentRejected",
  revoked: "dashboard.assignmentRevoked",
};

/** Satu kartu angka. Label di atas, nilai besar di bawah — dibaca sekilas. */
function Stat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "brand" | "warn" | "ok";
}) {
  const color =
    tone === "brand"
      ? "text-brand-text"
      : tone === "warn"
        ? "text-warn"
        : tone === "ok"
          ? "text-ok"
          : "text-ink";

  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <span className="text-[12px] font-semibold text-subtle">{label}</span>
      <span className={`text-[24px] font-bold leading-none tabular-nums ${color}`}>{value}</span>
    </div>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[var(--radius-md)] border border-dashed border-line-strong px-4 py-6 text-[13px] leading-relaxed text-muted">
      {children}
    </p>
  );
}

/**
 * Ringkasan dasbor. Kerangka, sidebar, dan sesi datang dari
 * `dashboard-layout.tsx`; halaman ini hanya berisi.
 */
export default function DashboardHome() {
  const { t, locale } = useT();
  const intl = INTL_LOCALE[locale];
  const { summary, loading, error, refresh } = useDashboard();

  if (!summary) {
    if (error) {
      return (
        <div className="rounded-[var(--radius-lg)] border border-danger/40 bg-danger-soft px-5 py-6">
          <p className="text-[14px] text-danger">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
          >
            {t("common.retry")}
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy={loading}>
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex h-[86px] flex-col gap-1 rounded-[var(--radius-lg)] border border-line bg-surface p-4"
          >
            <span className="text-[12px] font-semibold text-subtle">…</span>
          </div>
        ))}
      </div>
    );
  }

  const roleLabel =
    summary.role === "admin"
      ? t("dash.roleAdmin")
      : summary.role === "distributor"
        ? t("dash.roleDistributor")
        : t("dash.roleResident");

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[clamp(1.75rem,1.3rem+1.8vw,2.5rem)] font-bold leading-tight tracking-[-0.02em]">
              {t("dash.greeting", { name: summary.user.displayName })}
            </h1>
            <Badge
              tone={
                summary.role === "admin" ? "verified" : summary.role === "distributor" ? "pantau" : "badge"
              }
            >
              {roleLabel}
            </Badge>
          </div>
          <p className="text-[14px] text-muted">{t("dash.subtitle")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/dashboard/unggah"
            className="flex h-11 items-center rounded-[var(--radius-md)] bg-brand px-5 text-[14px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong"
          >
            {t("dash.quickUpload")}
          </Link>
          <Link
            to={summary.role === "admin" ? "/dashboard/admin" : "/cari"}
            className="flex h-11 items-center rounded-[var(--radius-md)] border border-line-strong px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            {summary.role === "admin" ? t("dash.quickAdmin") : t("dash.quickBrowse")}
          </Link>
        </div>
      </header>

      {/* --------------------------------------------------------- angka utama */}
      {summary.role === "distributor" ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t("dash.statBalance")} value={formatRupiah(summary.distributor.totals.balance, intl)} tone="brand" />
          <Stat label={t("dash.statRaised")} value={formatRupiah(summary.distributor.totals.totalIn, intl)} />
          <Stat label={t("dash.statHandled")} value={formatNumber(summary.distributor.totals.assignmentCount, intl)} />
          <Stat label={t("dash.statDonors")} value={formatNumber(summary.distributor.totals.donationCount, intl)} />
        </div>
      ) : summary.role === "admin" ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label={t("dash.adminVerifications")}
            value={formatNumber(summary.admin.pendingVerifications, intl)}
            tone={summary.admin.pendingVerifications > 0 ? "warn" : "ok"}
          />
          <Stat
            label={t("dash.adminPic")}
            value={formatNumber(summary.admin.pendingPicApplications, intl)}
            tone={summary.admin.pendingPicApplications > 0 ? "warn" : "ok"}
          />
          <Stat
            label={t("dash.adminContentReports")}
            value={formatNumber(summary.admin.openContentReports, intl)}
            tone={summary.admin.openContentReports > 0 ? "warn" : "ok"}
          />
          <Stat
            label={t("dash.adminDisbursements")}
            value={formatNumber(summary.admin.pendingDisbursements, intl)}
            tone={summary.admin.pendingDisbursements > 0 ? "warn" : "ok"}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={t("dash.statReports")} value={formatNumber(summary.reporter.postCount, intl)} />
          <Stat label={t("dash.statDonations")} value={formatRupiah(summary.donor.totalDonated, intl)} tone="brand" />
          <Stat
            label={t("dash.statConfirmations")}
            value={formatNumber(summary.reporter.pendingConfirmations, intl)}
            tone={summary.reporter.pendingConfirmations > 0 ? "warn" : "ok"}
          />
          <Stat label={t("dash.statBadges")} value={formatNumber(summary.user.badges.length, intl)} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title={t("dash.myReports")}
            action={
              <Link
                to="/dashboard/laporan"
                className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
              >
                {t("dash.viewAll")}
              </Link>
            }
          >
            {summary.reporter.posts.length === 0 ? (
              <Empty>{t("dash.myReportsEmpty")}</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {summary.reporter.posts.slice(0, 4).map((post) => (
                  <li key={post.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/bencana/${post.eventId}`}
                        className="inline-flex min-h-11 items-center text-[14px] font-semibold text-ink hover:text-brand-text"
                      >
                        {post.eventTitle ?? t("common.locationUnknown")}
                      </Link>
                      {post.needsReview ? <Badge tone="simulated">{t("dash.needsReview")}</Badge> : null}
                      <span className="ml-auto text-[12px] text-subtle">
                        {relativeTime(post.createdAt, intl)}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-muted">{post.excerpt}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={t("dash.myDonations")}
            action={
              <Link
                to="/dashboard/donasi"
                className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand-text underline-offset-4 hover:underline"
              >
                {t("dash.viewAll")}
              </Link>
            }
          >
            {summary.donor.donations.length === 0 ? (
              <Empty>{t("dash.myDonationsEmpty")}</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {summary.donor.donations.slice(0, 4).map((donation) => (
                  <li key={donation.id} className="flex flex-wrap items-baseline gap-2 py-3 first:pt-0 last:pb-0">
                    <span className="text-[14px] font-semibold tabular-nums text-ink">
                      {formatRupiah(donation.amount, intl)}
                    </span>
                    <Link
                      to={`/bencana/${donation.eventId}`}
                      className="min-w-0 truncate text-[13px] text-muted hover:text-ink"
                    >
                      {donation.eventTitle ?? t("common.locationUnknown")}
                    </Link>
                    <span className="ml-auto text-[12px] text-subtle">
                      {donation.paidAt
                        ? relativeTime(donation.paidAt, intl)
                        : t(donation.status === "pending" ? "donate.waiting" : "donate.failed")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {summary.role === "distributor" ? (
            <Panel title={t("dash.assignmentsTitle")}>
              {summary.distributor.assignments.length === 0 ? (
                <Empty>{t("dash.assignmentsEmpty")}</Empty>
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {summary.distributor.assignments.map((assignment) => (
                    <li
                      key={assignment.id}
                      className="flex flex-wrap items-center gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <Link
                        to={`/bencana/${assignment.eventId}`}
                        className="min-w-0 truncate text-[14px] font-semibold text-ink hover:text-brand-text"
                      >
                        {assignment.eventTitle ?? t("common.locationUnknown")}
                      </Link>
                      <Badge tone={assignment.status === "approved" ? "pantau" : "badge"}>
                        {t(ASSIGNMENT_KEYS[assignment.status] ?? "dashboard.assignmentApplied")}
                      </Badge>
                      <span className="ml-auto text-[12px] tabular-nums text-subtle">
                        {formatNumber(assignment.eventLikeCount, intl)} {t("feed.supportLabel")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4">
          {summary.reporter.pendingConfirmations > 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-warn/40 bg-warn-soft p-5">
              <p className="text-[15px] font-semibold text-warn">{t("dash.confirmTitle")}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{t("dash.confirmBody")}</p>
              <Link
                to="/dashboard/konfirmasi"
                className="mt-4 flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-warn text-[13px] font-semibold text-[var(--color-canvas)] transition-opacity hover:opacity-90"
              >
                {t("dash.confirmCta")} · {formatNumber(summary.reporter.pendingConfirmations, intl)}
              </Link>
            </div>
          ) : null}

          {summary.role === "distributor" ? (
            <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[15px] font-semibold text-ink">{t("dash.verifyTitle")}</p>
                <Badge tone={summary.distributor.verificationStatus === "verified" ? "verified" : "simulated"}>
                  {t(VERIFICATION_KEYS[summary.distributor.verificationStatus] ?? "account.verificationUnverified")}
                </Badge>
              </div>
              <p className="mt-1 text-[13px] text-muted">
                {t(LABEL_KEYS[summary.distributor.label])}
                {summary.distributor.homeCity ? ` · ${summary.distributor.homeCity}` : ""}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("dash.verifyBody")}</p>
              <Link
                to="/dashboard/penyalur"
                className="mt-4 flex h-10 items-center justify-center rounded-[var(--radius-md)] border border-line-strong text-[13px] font-semibold text-ink transition-colors hover:border-brand hover:text-brand-text"
              >
                {t("dash.verifyCta")}
              </Link>
            </div>
          ) : null}

          {summary.role === "admin" ? (
            <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
              <p className="text-[15px] font-semibold text-ink">{t("dash.adminQueue")}</p>
              <dl className="mt-3 flex flex-col gap-2 text-[13px]">
                {[
                  { label: t("dash.adminVerifications"), value: summary.admin.pendingVerifications },
                  { label: t("dash.adminPic"), value: summary.admin.pendingPicApplications },
                  { label: t("dash.adminContentReports"), value: summary.admin.openContentReports },
                  { label: t("dash.adminDisbursements"), value: summary.admin.pendingDisbursements },
                  { label: t("dash.adminMerge"), value: summary.admin.pendingMergeReviews },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="font-semibold tabular-nums text-ink">{formatNumber(row.value, intl)}</dd>
                  </div>
                ))}
              </dl>
              <Link
                to="/dashboard/admin"
                className="mt-4 flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-brand text-[13px] font-semibold text-[var(--color-brand-fg)] transition-colors hover:bg-brand-strong"
              >
                {t("dash.openAdmin")}
              </Link>
            </div>
          ) : null}

          <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
            <p className="text-[15px] font-semibold text-ink">{t("dash.badgesTitle")}</p>
            {summary.user.badges.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted">{t("dash.badgesEmpty")}</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {summary.user.badges.map((badge) => (
                  <li key={badge}>
                    <Badge tone="badge">
                      {badge === "reporter" ? t("account.badgeReporter") : t("account.badgeFunder")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

import type { DistributorLabel, VerificationStatus } from "@jangkau/shared";

import { apiFetch } from "~/shared/api/client";

export type DashboardPost = {
  id: string;
  eventId: string;
  eventTitle: string | null;
  eventLikeCount: number;
  excerpt: string;
  status: string;
  needsReview: boolean;
  createdAt: string;
};

export type DashboardDonation = {
  id: string;
  eventId: string;
  eventTitle: string | null;
  amount: number;
  status: string;
  isAnonymous: boolean;
  paidAt: string | null;
  createdAt: string;
};

type Base = {
  user: {
    id: string;
    displayName: string;
    accountType: string;
    isAdmin: boolean;
    badges: string[];
  };
  reporter: {
    postCount: number;
    needsReviewCount: number;
    posts: DashboardPost[];
    pendingConfirmations: number;
  };
  donor: {
    donationCount: number;
    totalDonated: number;
    donations: DashboardDonation[];
  };
};

export type DashboardSummary =
  | (Base & { role: "resident" })
  | (Base & {
      role: "distributor";
      distributor: {
        label: DistributorLabel;
        displayName: string;
        bio: string | null;
        homeCity: string | null;
        contactEmail: string | null;
        contactPhone: string | null;
        socialUrl: string | null;
        followerCount: number | null;
        verificationStatus: VerificationStatus;
        verifiedAt: string | null;
        rejectionReason: string | null;
        assignments: Array<{
          id: string;
          eventId: string;
          eventTitle: string | null;
          eventLikeCount: number;
          status: string;
          appliedAt: string | null;
          approvedAt: string | null;
        }>;
        totals: {
          assignmentCount: number;
          totalIn: number;
          totalOut: number;
          balance: number;
          donationCount: number;
        };
      };
    })
  | (Base & {
      role: "admin";
      admin: {
        pendingVerifications: number;
        pendingPicApplications: number;
        openContentReports: number;
        pendingDisbursements: number;
        pendingMergeReviews: number;
      };
    });

export function fetchDashboard(token: string): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>("/dashboard", { token });
}

/**
 * Salinan ringkasan terakhir di perangkat, per akun.
 *
 * Dasbor adalah halaman pertama setelah masuk; menampilkan kerangka selama
 * permintaan jaringan berjalan membuat judul dan angka utama terlambat muncul
 * (LCP terukur 4,76 detik). Salinan ini dipakai untuk melukis isi terakhir
 * seketika, lalu diperbarui di latar belakang — pola stale-while-revalidate.
 *
 * Disimpan per id pengguna supaya perangkat bersama tidak pernah menampilkan
 * data akun lain, dan dihapus saat keluar.
 */
const CACHE_PREFIX = "jangkau.dash.v1.";
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24;

type Cached = { at: number; payload: DashboardSummary };

export function readCachedDashboard(userId: string | undefined): DashboardSummary | null {
  if (!userId || typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached;
    if (!parsed?.at || Date.now() - parsed.at > CACHE_MAX_AGE_MS) return null;
    if (parsed.payload?.user?.id !== userId) return null;
    return parsed.payload;
  } catch {
    return null;
  }
}

export function writeCachedDashboard(payload: DashboardSummary): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(
      CACHE_PREFIX + payload.user.id,
      JSON.stringify({ at: Date.now(), payload } satisfies Cached),
    );
  } catch {
    // Penyimpanan penuh atau diblokir: dasbor tetap jalan tanpa salinan.
  }
}

/** Hapus salinan semua akun di perangkat ini — dipanggil saat keluar. */
export function clearDashboardCache(): void {
  if (typeof localStorage === "undefined") return;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(CACHE_PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // diabaikan
  }
}

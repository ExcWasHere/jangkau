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

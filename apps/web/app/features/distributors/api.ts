import { apiFetch } from "~/shared/api/client";

export type DistributorProfile = {
  distributor: {
    id: string;
    label: "organization" | "volunteer" | "creator";
    displayName: string;
    bio: string | null;
    homeCity: string | null;
    socialUrl: string | null;
    followerCount: number | null;
    verified: boolean;
    avatarUrl: string | null;
  };
  totals: {
    totalIn: number;
    totalOut: number;
    donationCount: number;
    handledEventCount: number;
    receiptCount: number;
  };
  assignments: Array<{
    assignmentId: string;
    eventId: string;
    totalIn: number;
    totalOut: number;
    balance: number;
    donationCount: number;
    poskoCount: number;
  }>;
  posko: Array<{
    id: string;
    eventId: string;
    name: string;
    address: string | null;
    headcount: number;
    capacity: number | null;
    surveyedAt: string | null;
    totalNeeded: number;
    totalFulfilled: number;
    openNeedCount: number;
  }>;
  receipts: Array<{
    id: string;
    itemName: string;
    category: string;
    quantity: number | null;
    unit: string | null;
    amount: number;
    merchant: string | null;
    purchasedAt: string | null;
    receiptUrl: string | null;
    note: string | null;
    status: "submitted" | "confirmed" | "rejected";
    stage: number | null;
  }>;
};

export function fetchDistributor(id: string): Promise<DistributorProfile> {
  return apiFetch<DistributorProfile>(`/distributors/${id}`);
}

export type PoskoDetail = {
  posko: {
    id: string;
    event_id: string;
    name: string;
    address: string | null;
    headcount: number;
    capacity: number | null;
    status: string;
    surveyed_at: string | null;
    lat: number;
    lng: number;
  };
  needs: Array<{
    id: string;
    item_name: string;
    category: string;
    unit: string;
    quantity_needed: number;
    quantity_fulfilled: number;
    priority: number;
    status: string;
    note: string | null;
  }>;
  stock: Array<{
    id: string;
    item_name: string;
    category: string;
    unit: string;
    quantity: number;
  }>;
  canManage: boolean;
};

export function fetchPosko(id: string, token?: string | null): Promise<PoskoDetail> {
  return apiFetch<PoskoDetail>(`/posko/${id}`, { token });
}

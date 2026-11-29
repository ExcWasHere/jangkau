import type { DisasterType, FeedSection } from "@jangkau/shared";

import { publicEnv } from "~/shared/lib/env";

export type FeedItem = {
  id: string;
  title: string;
  disasterType: DisasterType;
  summary: string | null;
  status: string;
  section: FeedSection;
  location: { lat: number; lng: number };
  region: {
    village: string | null;
    district: string | null;
    regency: string | null;
    province: string | null;
  };
  radiusM: number;
  severity: number;
  likeCount: number;
  postCount: number;
  picCount: number;
  poskoCount: number;
  coverUrl: string | null;
  firstReportedAt: string;
  lastActivityAt: string;
  uploaders: Array<{ id: string; name: string; username: string | null; post_count: number }>;
  hasPersonInCharge: boolean;
  likedByMe: boolean;
  /** Kapan berita pertama kali mencapai ambang; `null` bila belum pernah. */
  reachedLeaderboardAt: string | null;
  /** Dukungan terkunci karena berita sudah punya penanggung jawab (Pantau). */
  likesLocked: boolean;
};

export type FeedResponse = {
  items: FeedItem[];
  nextCursor: string | null;
  /** Ambang Leaderboard aktif, dibaca dari `app_settings` — jangan hardcode 50. */
  thresholdLikes: number;
};

/** Kartu podium: kartu event ringkas + peringkat dari `v_leaderboard`. */
export type LeaderboardItem = {
  id: string;
  title: string;
  disasterType: DisasterType;
  region: FeedItem["region"];
  likeCount: number;
  postCount: number;
  poskoCount: number;
  coverUrl: string | null;
  firstReportedAt: string;
  lastActivityAt: string;
  uploaders: FeedItem["uploaders"];
  rank: number;
};

/** Kartu Pantau: kartu event ringkas + dana dan progres kebutuhan. */
export type PantauItem = Omit<LeaderboardItem, "rank"> & {
  picCount: number;
  reachedLeaderboardAt: string | null;
  totalDonated: number;
  donorCount: number;
  needsFulfilledPct: number;
};

export type PersonInCharge = {
  assignmentId: string;
  distributorId: string;
  label: "organization" | "volunteer" | "creator";
  displayName: string;
  bio: string | null;
  verified: boolean;
  socialUrl: string | null;
  followerCount: number | null;
  totalIn: number;
  totalOut: number;
  balance: number;
  donationCount: number;
  handledEventCount: number;
  poskoCount: number;
};

export type PoskoSummary = {
  id: string;
  name: string;
  address: string | null;
  headcount: number;
  capacity: number | null;
  status: string;
  surveyed_at: string | null;
};

export type EventDetail = {
  event: FeedItem;
  likedByMe: boolean;
  thresholdLikes: number;
  personInCharge: PersonInCharge[];
  posko: PoskoSummary[];
  myApplication: { id: string; status: string; pitch: string | null } | null;
  viewer: {
    profileId: string;
    accountType: string;
    isAdmin: boolean;
    distributor: { label: string; verificationStatus: string } | null;
  } | null;
};

/**
 * Fetch dari server maupun browser. SSR memakai URL Worker yang sama,
 * jadi tidak ada jalur data kedua yang perlu dirawat.
 */
async function get<T>(path: string, token?: string | null): Promise<T> {
  const response = await fetch(`${publicEnv.apiBaseUrl}${path}`, {
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Response("Gagal memuat data dari API", { status: response.status });
  }

  return (await response.json()) as T;
}

export function fetchFeed(params: {
  section?: FeedSection | "all";
  limit?: number;
  cursor?: string;
}): Promise<FeedResponse> {
  const query = new URLSearchParams();
  if (params.section) query.set("section", params.section);
  if (params.limit) query.set("limit", String(params.limit));
  if (params.cursor) query.set("cursor", params.cursor);

  return get<FeedResponse>(`/events?${query.toString()}`);
}

export function fetchEvent(id: string, token?: string | null): Promise<EventDetail> {
  return get<EventDetail>(`/events/${id}`, token);
}

/** Podium Leaderboard, sudah berperingkat dari database. */
export function fetchLeaderboard(limit = 10): Promise<{ items: LeaderboardItem[]; thresholdLikes: number }> {
  return get(`/events/leaderboard?limit=${limit}`);
}

/** Kartu Pantau: dana terkumpul, jumlah donatur, progres kebutuhan. */
export function fetchPantau(limit = 6): Promise<{ items: PantauItem[]; thresholdLikes: number }> {
  return get(`/events/pantau?limit=${limit}`);
}

/**
 * Pemformat dipusatkan di `shared/lib/format.ts`; diekspor ulang di sini supaya
 * pemanggil lama (kartu, detail, donasi) tidak perlu diubah satu per satu.
 */
export { formatRupiah, relativeTime } from "~/shared/lib/format";

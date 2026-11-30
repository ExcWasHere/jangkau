import { Hono } from "hono";

import type { AppEnv } from "../../env.js";
import { raiseDbError } from "../../shared/db-errors.js";
import { requireAuth } from "../../shared/middleware/auth.js";
import { adminClient } from "../../shared/supabase.js";

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.use("*", requireAuth);

type PostRow = {
  id: string;
  event_id: string;
  body: string;
  status: string;
  needs_review: boolean;
  created_at: string;
  disaster_events: { id: string; title: string; like_count: number } | null;
};

type DonationRow = {
  id: string;
  event_id: string;
  amount: number | string;
  status: string;
  paid_at: string | null;
  created_at: string;
  is_anonymous: boolean;
  disaster_events: { title: string } | null;
};

/**
 * Ringkasan dasbor untuk satu akun, dalam satu perjalanan.
 *
 * Dasbor butuh empat sampai enam potongan data berbeda (laporan, donasi,
 * konfirmasi, verifikasi, antrean admin). Kalau klien memanggil endpoint
 * masing-masing, halaman baru selesai setelah semua permintaan berurutan, dan
 * setiap potongan harus menangani galatnya sendiri. Satu endpoint membuat
 * halaman punya satu keadaan memuat dan satu keadaan galat.
 *
 * Bentuk respons ditentukan oleh peran: `role` memberi tahu klien bagian mana
 * yang ada, dan bagian lain tidak dikirim sama sekali — bukan dikirim kosong.
 */
dashboardRoutes.get("/", async (c) => {
  const user = c.get("user");
  const admin = adminClient(c.env);

  const [badgesResult, postsResult, donationsResult, distributorResult] = await Promise.all([
    admin.from("profile_badges").select("badge").eq("profile_id", user.id),
    admin
      .from("posts")
      .select(
        "id, event_id, body, status, needs_review, created_at, disaster_events(id, title, like_count)",
      )
      .eq("author_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("donations")
      .select("id, event_id, amount, status, paid_at, created_at, is_anonymous, disaster_events(title)")
      .or(`donor_id.eq.${user.id},claimed_by.eq.${user.id}`)
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("distributor_profiles")
      .select(
        "label, display_name, bio, home_city, contact_email, contact_phone, social_url, follower_count, verification_status, verified_at, rejection_reason",
      )
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);

  for (const result of [badgesResult, postsResult, donationsResult, distributorResult]) {
    if (result.error) raiseDbError(result.error);
  }

  const posts = (postsResult.data ?? []) as unknown as PostRow[];
  const donations = (donationsResult.data ?? []) as unknown as DonationRow[];
  const badges = (badgesResult.data ?? []).map((row) => row.badge);

  const paid = donations.filter((row) => row.status === "paid");
  const totalDonated = paid.reduce((sum, row) => sum + Number(row.amount), 0);

  // Konfirmasi bukti belanja: hanya untuk berita yang pernah pengguna laporkan,
  // dan hanya yang belum ia putuskan. Dihitung di sini supaya dasbor bisa
  // menampilkan ajakan yang benar-benar berlaku.
  const reportedEventIds = [...new Set(posts.map((post) => post.event_id))];
  let pendingConfirmations = 0;

  if (reportedEventIds.length > 0) {
    const { data: expenses, error } = await admin
      .from("expenses")
      .select(
        "id, disbursements(pic_assignments(event_id)), expense_confirmations(profile_id)",
      )
      .eq("status", "submitted");

    if (error) raiseDbError(error);

    pendingConfirmations = (expenses ?? []).filter((expense) => {
      const eventId = (
        expense.disbursements as unknown as { pic_assignments?: { event_id?: string } } | null
      )?.pic_assignments?.event_id;
      if (!eventId || !reportedEventIds.includes(eventId)) return false;
      const confirmations =
        (expense.expense_confirmations as unknown as Array<{ profile_id: string }> | null) ?? [];
      return !confirmations.some((row) => row.profile_id === user.id);
    }).length;
  }

  const base = {
    user: {
      id: user.id,
      displayName: user.displayName,
      accountType: user.accountType,
      isAdmin: user.isAdmin,
      badges,
    },
    // Bagian yang berlaku untuk semua peran.
    reporter: {
      postCount: posts.length,
      needsReviewCount: posts.filter((post) => post.needs_review).length,
      posts: posts.slice(0, 6).map((post) => ({
        id: post.id,
        eventId: post.event_id,
        eventTitle: post.disaster_events?.title ?? null,
        eventLikeCount: post.disaster_events?.like_count ?? 0,
        excerpt: post.body.slice(0, 140),
        status: post.status,
        needsReview: post.needs_review,
        createdAt: post.created_at,
      })),
      pendingConfirmations,
    },
    donor: {
      donationCount: paid.length,
      totalDonated,
      donations: donations.slice(0, 6).map((row) => ({
        id: row.id,
        eventId: row.event_id,
        eventTitle: row.disaster_events?.title ?? null,
        amount: Number(row.amount),
        status: row.status,
        isAnonymous: row.is_anonymous,
        paidAt: row.paid_at,
        createdAt: row.created_at,
      })),
    },
  };

  // --- penyalur -------------------------------------------------------------
  if (distributorResult.data) {
    const profile = distributorResult.data;

    const [assignmentsResult, balanceResult] = await Promise.all([
      admin
        .from("pic_assignments")
        .select("id, event_id, status, pitch, applied_at, approved_at, disaster_events(id, title, like_count, approved_pic_count)")
        .eq("distributor_id", user.id)
        .order("applied_at", { ascending: false })
        .limit(20),
      admin
        .from("v_pic_balances")
        .select("pic_assignment_id, balance, total_in, total_out, donation_count")
        .eq("distributor_id", user.id),
    ]);

    if (assignmentsResult.error) raiseDbError(assignmentsResult.error);
    if (balanceResult.error) raiseDbError(balanceResult.error);

    const balances = balanceResult.data ?? [];

    return c.json({
      ...base,
      role: "distributor" as const,
      distributor: {
        label: profile.label,
        displayName: profile.display_name,
        bio: profile.bio,
        homeCity: profile.home_city,
        contactEmail: profile.contact_email,
        contactPhone: profile.contact_phone,
        socialUrl: profile.social_url,
        followerCount: profile.follower_count,
        verificationStatus: profile.verification_status,
        verifiedAt: profile.verified_at,
        rejectionReason: profile.rejection_reason,
        assignments: (assignmentsResult.data ?? []).map((row) => {
          const event = row.disaster_events as unknown as {
            id?: string;
            title?: string;
            like_count?: number;
          } | null;
          return {
            id: row.id,
            eventId: row.event_id,
            eventTitle: event?.title ?? null,
            eventLikeCount: event?.like_count ?? 0,
            status: row.status,
            appliedAt: row.applied_at,
            approvedAt: row.approved_at,
          };
        }),
        totals: {
          assignmentCount: balances.length,
          totalIn: balances.reduce((sum, row) => sum + Number(row.total_in), 0),
          totalOut: balances.reduce((sum, row) => sum + Number(row.total_out), 0),
          balance: balances.reduce((sum, row) => sum + Number(row.balance), 0),
          donationCount: balances.reduce((sum, row) => sum + Number(row.donation_count), 0),
        },
      },
    });
  }

  // --- admin ---------------------------------------------------------------
  if (user.isAdmin) {
    const [verifications, pics, reports, disbursements, mergeReview] = await Promise.all([
      admin
        .from("distributor_profiles")
        .select("profile_id", { count: "exact", head: true })
        .eq("verification_status", "pending"),
      admin.from("pic_assignments").select("id", { count: "exact", head: true }).eq("status", "applied"),
      admin.from("content_reports").select("id", { count: "exact", head: true }).eq("status", "open"),
      admin.from("disbursements").select("id", { count: "exact", head: true }).eq("status", "requested"),
      admin.from("posts").select("id", { count: "exact", head: true }).eq("needs_review", true),
    ]);

    return c.json({
      ...base,
      role: "admin" as const,
      admin: {
        pendingVerifications: verifications.count ?? 0,
        pendingPicApplications: pics.count ?? 0,
        openContentReports: reports.count ?? 0,
        pendingDisbursements: disbursements.count ?? 0,
        pendingMergeReviews: mergeReview.count ?? 0,
      },
    });
  }

  // --- warga ---------------------------------------------------------------
  return c.json({ ...base, role: "resident" as const });
});

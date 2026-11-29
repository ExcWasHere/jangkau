import type { AppEnv } from "../env.js";
import { adminClient } from "./supabase.js";

/**
 * Nilai ambang Leaderboard, dibaca dari `app_settings`.
 *
 * Angka ini sengaja tidak ditulis di kode: PRD MERGE-06 dan design.md §8.3.1
 * meminta UI menyebut angka yang sama dengan yang dipakai database. Kalau
 * admin mengubah ambang, pesan galat dan label ikut berubah tanpa deploy.
 *
 * Nilai cadangan 50 hanya dipakai kalau baris setting hilang — kondisi yang
 * tidak seharusnya terjadi karena migrasi mengisinya.
 */
const FALLBACK_THRESHOLD_LIKES = 50;

export async function readThresholdLikes(env: AppEnv["Bindings"]): Promise<number> {
  const { data } = await adminClient(env)
    .from("app_settings")
    .select("value")
    .eq("key", "trending_threshold_likes")
    .maybeSingle();

  // `value` bertipe jsonb; isinya angka polos seperti `50`.
  const value = Number(data?.value);
  return Number.isFinite(value) && value > 0 ? value : FALLBACK_THRESHOLD_LIKES;
}

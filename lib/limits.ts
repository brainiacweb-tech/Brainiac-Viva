import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AiKind } from "@/lib/ai/client";

/** Per-user daily caps on AI calls. Pro multiplies them. Tune here; the admin view shows real usage. */
export const DAILY_CAPS: Record<AiKind, number> = {
  analysis: 6,
  coach: 40,
  panel: 160,
  verdict: 8,
  live_grading: 30,
  live_questions: 60,
  slide_review: 6,
  pitch_feedback: 30,
  project_details: 20,
};
const PRO_MULTIPLIER = 4;

/** Free tier: this many completed mock defenses (with a verdict). Pro is unlimited. */
export const FREE_DEFENSES = 1;

export class LimitError extends Error {
  constructor(
    message: string,
    public readonly status = 429,
  ) {
    super(message);
  }
}

/** Throws LimitError when the user has used up today's calls of this kind. */
export async function assertDailyCap(userId: string, kind: AiKind, isPro: boolean) {
  const { getSettings } = await import("@/lib/settings");
  const cap = Math.round(DAILY_CAPS[kind] * (isPro ? PRO_MULTIPLIER : 1) * ((await getSettings()).cap_multiplier || 1));
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count, error } = await createAdminClient()
    .from("usage_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("created_at", since.toISOString());
  if (error) return; // never block on a logging failure
  if ((count ?? 0) >= cap) {
    throw new LimitError("You've reached today's limit for this feature. It resets at midnight (GMT). Chale, take a breather.");
  }
}

// ── In-memory burst limiter (per server instance). Stops rapid-fire abuse between DB checks. ──
const buckets = new Map<string, { tokens: number; at: number }>();

/** Token bucket: `perMinute` requests per minute with a burst of the same size. */
export function rateLimit(key: string, perMinute: number) {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: perMinute, at: now };
  b.tokens = Math.min(perMinute, b.tokens + ((now - b.at) / 60_000) * perMinute);
  b.at = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    throw new LimitError("Slow down a little. Too many requests in a short time.");
  }
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (now - v.at > 120_000) buckets.delete(k);
}

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

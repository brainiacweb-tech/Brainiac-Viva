import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ErrorEntry {
  source: "server" | "client";
  message: string;
  path?: string | null;
  digest?: string | null;
  userId?: string | null;
  userAgent?: string | null;
}

// Per server instance: the same message is stored at most once a minute, and no more than 30 entries a minute overall,
// so one broken page or a noisy browser can't flood the table.
const seen = new Map<string, number>();
let windowStart = 0;
let windowCount = 0;

const clip = (s: string | null | undefined, n: number) => (s ? s.slice(0, n) : null);

/** Records an unexpected error for the admin System page. Never throws and never blocks the caller. */
export function logError(e: ErrorEntry) {
  try {
    const now = Date.now();
    const key = `${e.source}|${e.path ?? ""}|${e.message}`;
    if (now - (seen.get(key) ?? 0) < 60_000) return;
    if (now - windowStart > 60_000) {
      windowStart = now;
      windowCount = 0;
    }
    if (++windowCount > 30) return;
    seen.set(key, now);
    if (seen.size > 500) for (const [k, t] of seen) if (now - t > 60_000) seen.delete(k);

    void createAdminClient()
      .from("error_log")
      .insert({
        source: e.source,
        message: clip(e.message, 1000) ?? "unknown error",
        path: clip(e.path, 300),
        digest: clip(e.digest, 100),
        user_id: e.userId ?? null,
        user_agent: clip(e.userAgent, 300),
      })
      .then(({ error }) => {
        if (error) console.error("[error-log]", error.code, error.message);
      });
  } catch {
    // logging must never break the request
  }
}

/** A short, content-free description of an unknown thrown value. */
export function describeError(err: unknown) {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  const e = err as { message?: unknown; code?: unknown } | null;
  if (typeof e?.message === "string") return `${String(e.code ?? "")} ${e.message}`.trim();
  return "unknown error";
}

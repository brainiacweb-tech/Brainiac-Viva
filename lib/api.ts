import "server-only";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiError } from "@/lib/ai/client";
import { describeError, logError } from "@/lib/error-log";
import { LimitError } from "@/lib/limits";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/db";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Signed-in, onboarded user for route handlers and server actions. */
export async function requireApiUser() {
  const supabase = await createClient();
  // getClaims verifies the session JWT locally against the project's signing keys: no round trip to Supabase.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) throw new HttpError(401, "Please sign in again.");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
  if (profile?.suspended_at) throw new HttpError(403, "This account is suspended.");
  if (profile?.role !== "admin" && (await getSettings()).maintenance_mode) throw new HttpError(503, "Brainiac Viva is under maintenance. Please try again shortly.");
  if (!profile?.onboarded) throw new HttpError(403, "Finish onboarding first.");
  return { supabase, userId, profile };
}

/** Maps known errors to a friendly message + status. Never leaks internals or project content. */
export function errorInfo(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError) return { status: err.status, message: err.message };
  if (err instanceof LimitError) return { status: err.status, message: err.message };
  if (err instanceof ZodError) return { status: 400, message: "Some of the details sent were not valid." };
  // A missing or cut-off JSON body (req.json() failing) is a bad request, not a server fault.
  if (err instanceof SyntaxError) return { status: 400, message: "Some of the details sent were not valid." };
  if (err instanceof AiError) {
    const message =
      err.code === "refusal"
        ? "The panel couldn't answer that one. Try rephrasing."
        : err.code === "not_configured"
          ? "AI is not configured on this server yet."
          : err.code === "paused"
            ? err.message
          : "The AI panel is busy right now. Please try again in a moment.";
    if (err.code !== "refusal" && err.code !== "paused") recordServerError(`AiError ${err.code}: ${err.message}`);
    return { status: err.code === "refusal" ? 422 : 503, message };
  }
  // Supabase errors are plain objects, not Error instances: describeError logs their code and message too.
  const description = describeError(err);
  console.error("[api]", description);
  recordServerError(description);
  return { status: 500, message: "Something went wrong on our side. Please try again." };
}

/** Stores the error with the page it came from (and the user, when known) for the admin System page. */
function recordServerError(message: string) {
  void (async () => {
    let path: string | null = null;
    let userAgent: string | null = null;
    let userId: string | null = null;
    try {
      const h = await headers();
      const ref = h.get("referer");
      path = ref ? new URL(ref).pathname : null;
      userAgent = h.get("user-agent");
      const { data } = await (await createClient()).auth.getClaims();
      userId = data?.claims?.sub ?? null;
    } catch {
      // outside a request (or no session): log without these details
    }
    logError({ source: "server", message, path, userAgent, userId });
  })();
}

export function errorResponse(err: unknown) {
  const { status, message } = errorInfo(err);
  return NextResponse.json({ error: message }, { status });
}

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export function actionError(err: unknown): { ok: false; error: string } {
  return { ok: false, error: errorInfo(err).message };
}

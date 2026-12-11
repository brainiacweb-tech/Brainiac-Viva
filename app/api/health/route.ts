import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * For uptime monitors (UptimeRobot, Better Stack and the like). 200 when the app and its database answer, 503 when
 * the database doesn't. Says nothing about users or data.
 */
export async function GET() {
  const t = performance.now();
  let db = false;
  try {
    const { error } = await Promise.race([
      createAdminClient().from("app_settings").select("key", { head: true, count: "exact" }).limit(1),
      new Promise<{ error: Error }>((resolve) => setTimeout(() => resolve({ error: new Error("timeout") }), 5000)),
    ]);
    db = !error;
  } catch {
    db = false;
  }
  return NextResponse.json(
    { ok: db, database: db ? "up" : "down", ms: Math.round(performance.now() - t), region: process.env.VERCEL_REGION ?? "local" },
    { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

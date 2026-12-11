import { NextResponse } from "next/server";
import { z } from "zod";
import { logError } from "@/lib/error-log";
import { clientIp, rateLimit } from "@/lib/limits";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({
  message: z.string().min(1).max(1000),
  path: z.string().max(300).nullable().optional(),
  digest: z.string().max(100).nullable().optional(),
});

/** Browser error reports. Open to guests (the demo runs signed out), rate limited, and never echoes anything back. */
export async function POST(req: Request) {
  try {
    rateLimit(`client-error:${clientIp(req.headers)}`, 10);
    const body = Body.parse(await req.json());
    let userId: string | null = null;
    try {
      const { data } = await (await createClient()).auth.getClaims();
      userId = data?.claims?.sub ?? null;
    } catch {
      // guests report too
    }
    logError({ source: "client", message: body.message, path: body.path ?? null, digest: body.digest ?? null, userId, userAgent: req.headers.get("user-agent") });
  } catch {
    // bad or too-frequent reports are dropped silently
  }
  return new NextResponse(null, { status: 204 });
}

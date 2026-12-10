import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";

/** Ends a session. The verdict is generated on the verdict page. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireApiUser();
    const id = z.string().uuid().parse((await params).id);
    const { dropOpen } = z.object({ dropOpen: z.boolean().optional() }).parse(await req.json().catch(() => ({})));
    const { data: session } = await supabase.from("defense_sessions").select("id, status").eq("id", id).maybeSingle();
    if (!session) throw new HttpError(404, "Session not found.");
    if (dropOpen) {
      const { data: last } = await supabase.from("turns").select("id, answer, skipped").eq("session_id", id).order("idx", { ascending: false }).limit(1).maybeSingle();
      if (last && last.answer === null && !last.skipped) await supabase.from("turns").delete().eq("id", last.id);
    }
    const { count } = await supabase.from("turns").select("id", { count: "exact", head: true }).eq("session_id", id);
    if (!count) {
      await supabase.from("defense_sessions").update({ status: "abandoned", ended_at: new Date().toISOString() }).eq("id", id);
      throw new HttpError(400, "Answer at least one question to get a verdict.");
    }
    await supabase.from("defense_sessions").update({ status: "completed", ended_at: new Date().toISOString() }).eq("id", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

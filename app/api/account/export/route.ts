import { NextResponse } from "next/server";
import { errorResponse, requireApiUser } from "@/lib/api";
import { rateLimit } from "@/lib/limits";

/** Download everything we hold about the signed-in user, as JSON. */
export async function GET() {
  try {
    const { supabase, userId } = await requireApiUser();
    rateLimit(`export:${userId}`, 3);
    const [profile, memberships, sessions, rooms] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase.from("project_members").select("project_id, member_role").eq("user_id", userId),
      supabase.from("defense_sessions").select("*, turns(*), verdicts(*)").eq("user_id", userId),
      supabase.from("room_members").select("room_id, project_id, share_scores, share_transcripts, joined_at, rooms(name)").eq("user_id", userId),
    ]);
    const ids = (memberships.data ?? []).map((m) => m.project_id);
    const [projects, documents, coach] = await Promise.all([
      supabase.from("projects").select("*").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
      supabase.from("documents").select("id, project_id, kind, file_name, pages, chapters, parsed_text, created_at").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
      supabase.from("coach_outputs").select("project_id, section, content, created_at").in("project_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
    ]);
    const body = JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        profile: profile.data,
        projects: projects.data,
        project_memberships: memberships.data,
        documents: documents.data,
        coaching: coach.data,
        defense_sessions: sessions.data,
        defense_rooms: rooms.data,
      },
      null,
      2,
    );
    return new NextResponse(body, {
      headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="brainiac-viva-export-${new Date().toISOString().slice(0, 10)}.json"` },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

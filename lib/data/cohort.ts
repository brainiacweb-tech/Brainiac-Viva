import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import type { RoomSettings } from "@/lib/data/sessions";
import { CRITERIA, type CriteriaScores, type RubricCriterion } from "@/lib/rubric";
import { readiness, weakestCriteria } from "@/lib/scoring";
import { createAdminClient } from "@/lib/supabase/admin";

export interface RoomRow {
  id: string;
  name: string;
  join_code: string;
  rubric: RubricCriterion[];
  settings: RoomSettings;
  created_at: string;
}

/** The room, only if the signed-in user is its lecturer (RLS on rooms enforces it). */
export async function loadOwnRoom(supabase: SupabaseClient, roomId: string, userId: string) {
  const { data } = await supabase.from("rooms").select("id, name, join_code, rubric, settings, created_at").eq("id", roomId).eq("lecturer_id", userId).maybeSingle();
  return data as RoomRow | null;
}

export interface CohortRow {
  user_id: string;
  name: string;
  project_id: string | null;
  project_title: string | null;
  group: string[];
  shared: boolean;
  share_transcripts: boolean;
  readiness: number | null;
  last_score: number | null;
  weakest: string | null;
  sessions: number;
  fixes_done: number | null;
  fixes_total: number | null;
  joined_at: string;
}

/**
 * Cohort dashboard rows. Read with the service role AFTER the caller proved they own the room,
 * and only for students in that room. Scores appear only when the student switched on sharing.
 */
export async function loadCohort(roomId: string): Promise<CohortRow[]> {
  const admin = createAdminClient();
  const { data: members } = await admin
    .from("room_members")
    .select("user_id, project_id, share_scores, share_transcripts, joined_at, profiles(full_name), projects(title)")
    .eq("room_id", roomId)
    .order("joined_at");
  if (!members?.length) return [];

  const projectIds = [...new Set(members.map((m) => m.project_id).filter(Boolean))] as string[];
  const userIds = members.map((m) => m.user_id as string);
  const [{ data: sessions }, { data: groupRows }, { data: fixes }, { data: fixStatus }] = await Promise.all([
    admin
      .from("defense_sessions")
      .select("user_id, project_id, started_at, status, verdicts(score, criteria), turns(target_area, score)")
      .in("user_id", userIds)
      .in("project_id", projectIds.length ? projectIds : ["00000000-0000-0000-0000-000000000000"])
      .eq("status", "completed")
      .order("started_at", { ascending: false }),
    admin.from("project_members").select("project_id, profiles(full_name)").in("project_id", projectIds.length ? projectIds : ["00000000-0000-0000-0000-000000000000"]),
    admin.from("coach_outputs").select("project_id, content, created_at").eq("section", "fixes").in("project_id", projectIds.length ? projectIds : ["00000000-0000-0000-0000-000000000000"]).order("created_at", { ascending: false }),
    admin.from("fix_status").select("project_id, item_key, done").in("project_id", projectIds.length ? projectIds : ["00000000-0000-0000-0000-000000000000"]),
  ]);

  return members.map((m) => {
    const shared = Boolean(m.share_scores);
    const mine = (sessions ?? []).filter((s) => s.user_id === m.user_id && s.project_id === m.project_id);
    const graded = mine
      .map((s) => (Array.isArray(s.verdicts) ? s.verdicts[0] : s.verdicts) as { score: number; criteria: CriteriaScores } | undefined)
      .filter((v): v is { score: number; criteria: CriteriaScores } => Boolean(v));
    const covered = new Set<string>();
    for (const s of mine) for (const t of (s.turns ?? []) as { target_area: string | null; score: number | null }[]) if (t.target_area && (t.score ?? 0) >= 6) covered.add(t.target_area);
    const fixRow = (fixes ?? []).find((f) => f.project_id === m.project_id);
    const items = ((fixRow?.content as { items?: { key: string }[] } | undefined)?.items ?? []).map((i) => i.key);
    const done = new Set((fixStatus ?? []).filter((f) => f.project_id === m.project_id && f.done).map((f) => f.item_key));
    const fixesTotal = items.length || null;
    const fixesDone = fixesTotal ? items.filter((k) => done.has(k)).length : null;
    const weakKey = graded[0] ? weakestCriteria(graded[0].criteria, 1)[0] : undefined;
    return {
      user_id: m.user_id as string,
      name: ((m.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "Student") as string,
      project_id: (m.project_id as string | null) ?? null,
      project_title: (m.projects as unknown as { title: string } | null)?.title ?? null,
      group: (groupRows ?? []).filter((g) => g.project_id === m.project_id).map((g) => (g.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "Member"),
      shared,
      share_transcripts: Boolean(m.share_transcripts),
      readiness: shared
        ? readiness({ recentScores: graded.map((g) => g.score), areasCovered: [...covered].filter((a) => (QUESTION_AREAS as readonly string[]).includes(a)).length, totalAreas: QUESTION_AREAS.length, fixesDone, fixesTotal })
        : null,
      last_score: shared ? (graded[0]?.score ?? null) : null,
      weakest: shared && weakKey ? (CRITERIA.find((c) => c.key === weakKey)?.label ?? null) : null,
      sessions: shared ? mine.length : 0,
      fixes_done: shared ? fixesDone : null,
      fixes_total: shared ? fixesTotal : null,
      joined_at: m.joined_at as string,
    };
  });
}

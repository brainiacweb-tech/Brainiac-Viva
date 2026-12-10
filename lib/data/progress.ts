import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import type { SessionLength, Strictness } from "@/lib/panel/config";
import type { CriteriaScores } from "@/lib/rubric";
import { readiness } from "@/lib/scoring";

export interface HistoryItem {
  id: string;
  started_at: string;
  strictness: Strictness;
  length: SessionLength;
  status: string;
  score: number | null;
  grade: string | null;
  criteria: CriteriaScores | null;
  questions: number;
}

/** One user's practice on one project: history, chart points, coverage, fixes and readiness. */
export async function loadProgress(supabase: SupabaseClient, userId: string, projectId: string) {
  const [{ data: sessions }, { data: fixes }, { data: fixStatus }] = await Promise.all([
    supabase
      .from("defense_sessions")
      .select("id, started_at, strictness, length, status, verdicts(score, grade, criteria), turns(target_area, score)")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .in("status", ["completed", "active", "paused"])
      .order("started_at", { ascending: false })
      .limit(60),
    supabase.from("coach_outputs").select("content").eq("project_id", projectId).eq("section", "fixes").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("fix_status").select("item_key, done").eq("project_id", projectId),
  ]);

  const covered = new Set<string>();
  const history: HistoryItem[] = (sessions ?? []).map((s) => {
    const v = (Array.isArray(s.verdicts) ? s.verdicts[0] : s.verdicts) as { score: number; grade: string; criteria: CriteriaScores } | null | undefined;
    const turns = (s.turns ?? []) as { target_area: string | null; score: number | null }[];
    for (const t of turns) if (t.target_area && (t.score ?? 0) >= 6) covered.add(t.target_area);
    return {
      id: s.id as string,
      started_at: s.started_at as string,
      strictness: s.strictness as Strictness,
      length: s.length as SessionLength,
      status: s.status as string,
      score: v?.score ?? null,
      grade: v?.grade ?? null,
      criteria: v?.criteria ?? null,
      questions: turns.length,
    };
  });

  const graded = history.filter((h) => h.score !== null);
  const items = ((fixes?.content as { items?: { key: string }[] } | null)?.items ?? []).map((i) => i.key);
  const doneKeys = new Set((fixStatus ?? []).filter((f) => f.done).map((f) => f.item_key as string));
  const fixesTotal = items.length || null;
  const fixesDone = fixesTotal ? items.filter((k) => doneKeys.has(k)).length : null;
  const areasCovered = [...covered].filter((a) => (QUESTION_AREAS as readonly string[]).includes(a)).length;

  return {
    history,
    points: [...graded].reverse().map((h) => ({ date: h.started_at, score: h.score!, ...(h.criteria ?? {}) })),
    areasCovered,
    totalAreas: QUESTION_AREAS.length,
    fixesDone,
    fixesTotal,
    readiness: readiness({ recentScores: graded.map((h) => h.score!), areasCovered, totalAreas: QUESTION_AREAS.length, fixesDone, fixesTotal }),
    lastVerdict: graded[0] ?? null,
  };
}

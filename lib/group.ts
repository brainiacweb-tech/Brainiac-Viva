import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { CRITERION_AREAS, type CriteriaScores, type CriterionKey } from "@/lib/rubric";

export interface MemberStats {
  user_id: string;
  full_name: string | null;
  last_criteria: Partial<CriteriaScores> | null;
  last_score: number | null;
}

/** A member's strength in a question area: the mean of the verdict criteria that area exercises. */
export function areaStrength(criteria: Partial<CriteriaScores> | null, area: string): number | null {
  if (!criteria) return null;
  const keys = (Object.keys(CRITERION_AREAS) as CriterionKey[]).filter((k) => CRITERION_AREAS[k].includes(area));
  const vals = keys.map((k) => criteria[k]).filter((v): v is number => typeof v === "number");
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/**
 * "Who answers what": give each question area to the member who scores best on it, while spreading
 * the load so nobody owns more than their share. Members with no graded sessions fill the remaining areas.
 */
export function suggestOwners(members: MemberStats[], areas: readonly string[] = QUESTION_AREAS): Record<string, string> {
  if (!members.length) return {};
  const cap = Math.ceil(areas.length / members.length);
  const load = new Map(members.map((m) => [m.user_id, 0]));
  const result: Record<string, string> = {};
  // Most decisive areas first: where the best and worst member differ most.
  const ranked = [...areas]
    .map((a) => {
      const s = members.map((m) => areaStrength(m.last_criteria, a) ?? -1);
      return { a, spread: Math.max(...s) - Math.min(...s) };
    })
    .sort((x, y) => y.spread - x.spread);
  for (const { a } of ranked) {
    const best = [...members]
      .filter((m) => load.get(m.user_id)! < cap)
      .sort((x, y) => (areaStrength(y.last_criteria, a) ?? -1) - (areaStrength(x.last_criteria, a) ?? -1) || load.get(x.user_id)! - load.get(y.user_id)!)[0];
    if (!best) continue;
    result[a] = best.user_id;
    load.set(best.user_id, load.get(best.user_id)! + 1);
  }
  return result;
}

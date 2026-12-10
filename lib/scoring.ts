import { CRITERIA, CRITERION_AREAS, type CriteriaScores, type CriterionKey } from "@/lib/rubric";

/** Letter grade on the common Ghanaian university scale (A 70+, B 60-69, C 50-59, D 40-49, F below 40). */
export function gradeFor(score: number) {
  if (score >= 70) return "A";
  if (score >= 60) return "B";
  if (score >= 50) return "C";
  if (score >= 40) return "D";
  return "F";
}

export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

/** The weakest criteria first; ties keep the CRITERIA order. */
export function weakestCriteria(criteria: Partial<CriteriaScores>, n = 2): CriterionKey[] {
  return [...CRITERIA]
    .map((c, i) => ({ key: c.key, v: criteria[c.key] ?? 100, i }))
    .sort((a, b) => a.v - b.v || a.i - b.i)
    .slice(0, n)
    .map((c) => c.key);
}

/** Question areas to drill for "Retry weak spots". */
export function focusAreasFor(criteria: Partial<CriteriaScores>, n = 2) {
  const areas = new Set<string>();
  for (const k of weakestCriteria(criteria, n)) for (const a of CRITERION_AREAS[k]) areas.add(a);
  return [...areas].slice(0, 3);
}

export interface ReadinessInput {
  /** Most recent verdict scores, newest first. */
  recentScores: number[];
  /** Question areas the student has answered at least once with a decent score (>= 6/10). */
  areasCovered: number;
  totalAreas: number;
  /** Fix-before-defense items done / total (null when there is no fix list yet). */
  fixesDone: number | null;
  fixesTotal: number | null;
}

/**
 * Readiness 0-100: recent performance matters most, then breadth of practice, then fixing known weaknesses.
 * Weights are renormalised when a part is missing (no fix list yet), so the meter never punishes what it can't see.
 */
export function readiness(input: ReadinessInput) {
  const parts: { w: number; v: number }[] = [];
  if (input.recentScores.length) {
    const recent = input.recentScores.slice(0, 3);
    // Newest counts most: weights 3, 2, 1.
    const weights = [3, 2, 1].slice(0, recent.length);
    const avg = recent.reduce((s, v, i) => s + v * weights[i]!, 0) / weights.reduce((a, b) => a + b, 0);
    // A single session can't make you "ready": cap confidence until there are 3 sessions.
    parts.push({ w: 0.6, v: avg * (0.7 + 0.1 * recent.length) });
  } else {
    parts.push({ w: 0.6, v: 0 });
  }
  parts.push({ w: 0.25, v: input.totalAreas ? (100 * Math.min(input.areasCovered, input.totalAreas)) / input.totalAreas : 0 });
  if (input.fixesTotal) parts.push({ w: 0.15, v: (100 * (input.fixesDone ?? 0)) / input.fixesTotal });
  const totalW = parts.reduce((s, p) => s + p.w, 0);
  return clamp(parts.reduce((s, p) => s + p.w * p.v, 0) / totalW);
}

export function readinessLabel(r: number) {
  if (r >= 80) return "Defense-ready";
  if (r >= 60) return "Nearly there";
  if (r >= 35) return "Building up";
  if (r > 0) return "Just started";
  return "Not started";
}

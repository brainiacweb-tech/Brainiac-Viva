/** The 6 verdict criteria (radar chart axes) and the default lecturer rubric built on them. */
export const CRITERIA = [
  { key: "methodology", label: "Methodology" },
  { key: "relevance", label: "Relevance" },
  { key: "technical", label: "Technical depth" },
  { key: "clarity", label: "Clarity" },
  { key: "confidence", label: "Confidence" },
  { key: "pressure", label: "Handling pressure" },
] as const;
export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type CriteriaScores = Record<CriterionKey, number>;

/** Which question areas exercise which criterion (used for "retry weak spots" and group ownership). */
export const CRITERION_AREAS: Record<CriterionKey, string[]> = {
  methodology: ["Methodology", "Limitations"],
  relevance: ["Relevance and Contribution", "Literature"],
  technical: ["Technical/System"],
  clarity: ["Findings and Recommendations"],
  confidence: ["Relevance and Contribution", "Findings and Recommendations"],
  pressure: ["Limitations", "Methodology"],
};

export interface RubricCriterion {
  key: string;
  label: string;
  weight: number;
  description?: string;
}

export const DEFAULT_RUBRIC: RubricCriterion[] = [
  { key: "problem", label: "Problem & objectives", weight: 15, description: "Clear problem, achievable objectives" },
  { key: "literature", label: "Literature & gap", weight: 10, description: "Relevant sources, a real gap" },
  { key: "methodology", label: "Methodology", weight: 25, description: "Appropriate, justified, rigorous" },
  { key: "results", label: "Results / implementation", weight: 25, description: "Evidence, working system, analysis" },
  { key: "presentation", label: "Presentation", weight: 10, description: "Structure, slides, timing" },
  { key: "defense", label: "Answering questions", weight: 15, description: "Accurate, confident, honest" },
];

export function weightedTotal(rubric: RubricCriterion[], scores: Record<string, number>) {
  const totalWeight = rubric.reduce((n, c) => n + c.weight, 0) || 1;
  const sum = rubric.reduce((n, c) => n + (Math.max(0, Math.min(100, scores[c.key] ?? 0)) * c.weight) / 100, 0);
  return Math.round((sum / totalWeight) * 100);
}

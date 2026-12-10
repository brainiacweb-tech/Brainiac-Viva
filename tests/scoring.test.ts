import { describe, expect, it } from "vitest";
import { focusAreasFor, gradeFor, readiness, readinessLabel, weakestCriteria } from "@/lib/scoring";
import { DEFAULT_RUBRIC, weightedTotal } from "@/lib/rubric";

describe("gradeFor", () => {
  it("uses the Ghanaian university scale", () => {
    expect([75, 70, 65, 55, 45, 39].map(gradeFor)).toEqual(["A", "A", "B", "C", "D", "F"]);
  });
});

describe("weakestCriteria / focusAreasFor", () => {
  const c = { methodology: 40, relevance: 80, technical: 55, clarity: 70, confidence: 90, pressure: 60 };
  it("returns the lowest criteria first", () => {
    expect(weakestCriteria(c, 2)).toEqual(["methodology", "technical"]);
  });
  it("maps weak criteria to at most 3 question areas", () => {
    const a = focusAreasFor(c);
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(3);
    expect(a).toContain("Methodology");
  });
});

describe("readiness", () => {
  it("is 0 with nothing done", () => {
    expect(readiness({ recentScores: [], areasCovered: 0, totalAreas: 6, fixesDone: null, fixesTotal: null })).toBe(0);
  });
  it("one great session can't make you fully ready", () => {
    const r = readiness({ recentScores: [100], areasCovered: 6, totalAreas: 6, fixesDone: null, fixesTotal: null });
    expect(r).toBeLessThan(100);
  });
  it("reaches 100 with three perfect sessions, full coverage and all fixes", () => {
    expect(readiness({ recentScores: [100, 100, 100], areasCovered: 6, totalAreas: 6, fixesDone: 5, fixesTotal: 5 })).toBe(100);
  });
  it("weights newer scores more", () => {
    const base = { areasCovered: 3, totalAreas: 6, fixesDone: null, fixesTotal: null };
    expect(readiness({ ...base, recentScores: [80, 40, 40] })).toBeGreaterThan(readiness({ ...base, recentScores: [40, 40, 80] }));
  });
  it("labels", () => {
    expect(readinessLabel(85)).toBe("Defense-ready");
    expect(readinessLabel(0)).toBe("Not started");
  });
});

describe("weightedTotal", () => {
  it("default rubric weights sum to 100", () => {
    expect(DEFAULT_RUBRIC.reduce((n, c) => n + c.weight, 0)).toBe(100);
  });
  it("is the weighted mean", () => {
    const all70 = Object.fromEntries(DEFAULT_RUBRIC.map((c) => [c.key, 70]));
    expect(weightedTotal(DEFAULT_RUBRIC, all70)).toBe(70);
  });
});

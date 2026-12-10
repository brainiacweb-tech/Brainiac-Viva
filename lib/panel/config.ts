import { DEFAULT_PANEL, EXTERNAL_EXAMINER, type Panelist, type PanelistId } from "./panelists";

export type Strictness = "gentle" | "standard" | "hard";
export type SessionLength = "quick" | "full" | "marathon";
export type AnswerMode = "type" | "voice";

export const LENGTH_TURNS: Record<SessionLength, number> = { quick: 5, full: 10, marathon: 15 };
export const LENGTH_LABEL: Record<SessionLength, string> = { quick: "Quick · 5 questions", full: "Full · 10 questions", marathon: "Marathon · 15 questions" };
export const STRICTNESS_LABEL: Record<Strictness, string> = { gentle: "Gentle", standard: "Standard", hard: "Hard Prof" };
export const STRICTNESS_HINT: Record<Strictness, string> = {
  gentle: "Encouraging. Hints when you're stuck.",
  standard: "A typical panel. Fair but probing.",
  hard: "Sceptical, presses for numbers, may cut you off.",
};

/** On Hard Prof, the panel cuts in once an answer runs past this many seconds. */
export const INTERRUPT_AFTER_SECONDS = 75;

export interface PanelOverride {
  id: PanelistId;
  name?: string;
  role?: string;
  focus?: string;
}

/** Room settings can rename/customise panelists and add the external examiner. */
export function resolvePanel(overrides?: PanelOverride[] | null, includeExternal = false): Panelist[] {
  const base = includeExternal ? [...DEFAULT_PANEL, EXTERNAL_EXAMINER] : [...DEFAULT_PANEL];
  if (!overrides?.length) return base;
  return base.map((p) => {
    const o = overrides.find((x) => x.id === p.id);
    return o ? { ...p, name: o.name?.trim() || p.name, role: o.role?.trim() || p.role, focus: o.focus?.trim() || p.focus } : p;
  });
}

export interface TranscriptTurn {
  speaker: PanelistId;
  reaction: string;
  question: string;
  target_area: string;
  follow_up: boolean;
  answer: string | null;
  answer_seconds: number | null;
  skipped: boolean;
  addressed_to_name?: string | null;
}

/** Rotation: the next main question goes to the next panelist in order; follow-ups stay with the asker. */
export function nextSpeaker(panel: Panelist[], turns: Pick<TranscriptTurn, "speaker" | "follow_up">[]): PanelistId {
  const mains = turns.filter((t) => !t.follow_up).length;
  return panel[mains % panel.length]!.id;
}

/** How many follow-ups in a row have been asked on the current topic. */
export function followUpStreak(turns: Pick<TranscriptTurn, "follow_up">[]) {
  let n = 0;
  for (let i = turns.length - 1; i >= 0 && turns[i]!.follow_up; i--) n++;
  return n;
}

export const PRESENTATION_TURN = (panel: Panelist[]): Omit<TranscriptTurn, "answer" | "answer_seconds" | "skipped"> => ({
  speaker: (panel.find((p) => p.id === "owusu") ?? panel[0]!).id,
  reaction: "Good morning, and welcome.",
  question: "You have three minutes. Please present your project: the problem, what you did, and what you found.",
  target_area: "Relevance and Contribution",
  follow_up: false,
});

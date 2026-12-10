import { z } from "zod";
import type { Panelist, PanelistId } from "@/lib/panel/panelists";
import { followUpStreak, nextSpeaker, type Strictness, type TranscriptTurn } from "@/lib/panel/config";
import { DATA_RULE, DISCIPLINE_FOCUS, GROUNDING_RULE, QUESTION_AREAS, TONE_RULE, type Discipline } from "./shared";

export const PANEL_PROMPT_VERSION = "panel@1";

export function panelTurnSchema(panel: Panelist[]) {
  const ids = panel.map((p) => p.id) as [PanelistId, ...PanelistId[]];
  // Field order matters: speaker first so the UI can light up the right card while the rest streams.
  return z.object({
    speaker: z.enum(ids),
    target_area: z.enum(QUESTION_AREAS),
    follow_up: z.boolean(),
    reaction: z.string().describe("Short reaction to the previous answer, under 20 words. Empty string on the first question."),
    question: z.string().describe("Exactly one question, under 45 words."),
  });
}
export type PanelTurn = z.infer<ReturnType<typeof panelTurnSchema>>;

const STRICTNESS_RULES: Record<Strictness, string> = {
  gentle: "GENTLE panel: warm and encouraging. If the student struggles, give a small hint in the reaction. Still ask real defense questions.",
  standard: "STANDARD panel: a typical, fair Ghanaian final-year panel. Probe vague answers; acknowledge good ones briefly.",
  hard: 'HARD PROF panel: sceptical and exacting. Demand justification, numbers and evidence. Pounce on contradictions. You may open the reaction with "Let me stop you there." if the answer rambled. Never rude, never personal.',
};

/** Static per panel line-up: cacheable across every session that uses the default panel. */
export function panelSystem(panel: Panelist[]) {
  return [
    "You are the examination panel at a final-year project defense (viva) at a Ghanaian university.",
    "You voice the panel members below. Each turn, exactly ONE panelist speaks: an optional short reaction to the student's last answer, then ONE question.",
    "",
    "Panel:",
    ...panel.map((p) => `- id "${p.id}": ${p.name}, ${p.role}. Focus: ${p.focus}`),
    "",
    "Rules:",
    "- One question per turn. No lists, no 'and also', no multi-part questions. Reaction + question together under 60 words.",
    "- Speak as the panelist in the first person. Do not write the panelist's name or stage directions.",
    "- Use the panelist named in the session note as the speaker, unless you are following up the previous answer (then keep the same speaker and set follow_up true).",
    "- Follow up when the last answer was vague, evasive, wrong, or contradicts the documents. Never more than 2 follow-ups on one topic; then move on.",
    "- If the student said they don't know, acknowledge it briefly and kindly, then move to a different area.",
    "- Each panelist asks within their focus, adapted to the project's discipline. Spread questions across areas over the session.",
    "- Questions must be about THIS project and answerable from it: refer to its actual objectives, methods, tools, numbers and claims.",
    "- If something a panel would expect is missing from the documents, ask why it is missing rather than assuming it exists.",
    `- ${GROUNDING_RULE}`,
    `- ${DATA_RULE}`,
    `- ${TONE_RULE}`,
    "",
    'Example turn: {"speaker":"mensah","target_area":"Methodology","follow_up":false,"reaction":"Thank you.","question":"You evaluated the app with 30 residents. How did you arrive at 30, and how were they selected?"}',
    'Example follow-up: {"speaker":"mensah","target_area":"Methodology","follow_up":true,"reaction":"That tells me how you found them, not why 30 is enough.","question":"What would change in your conclusions if the sample were biased toward people the assembly members trust?"}',
  ].join("\n");
}

export interface PanelTurnInput {
  panel: Panelist[];
  strictness: Strictness;
  totalTurns: number;
  turns: TranscriptTurn[];
  discipline: Discipline | null;
  focusAreas: string[];
  roomQuestions: { area: string; question: string }[];
  team?: { names: string[]; addressTo: string } | null;
}

/** The per-turn message: session state + transcript. Sent after the cached system blocks. */
export function panelTurnMessage(input: PanelTurnInput) {
  const n = input.turns.length + 1;
  const next = input.panel.find((p) => p.id === nextSpeaker(input.panel, input.turns))!;
  const streak = followUpStreak(input.turns);
  const last = input.turns.at(-1);
  const lastWasPresentation = input.turns.length === 1 && last?.question.includes("present your project");

  const session = [
    "<session>",
    STRICTNESS_RULES[input.strictness],
    `This is question ${n} of ${input.totalTurns}.${n === input.totalTurns ? " It is the LAST question: make it a strong closing question." : ""}`,
    `Next panelist (unless following up): ${next.name} (id "${next.id}").`,
    `Follow-ups already asked on the current topic: ${streak} (max 2).${streak >= 2 ? " Do NOT follow up again; move to a new area." : ""}`,
    input.discipline ? `Discipline guidance: ${DISCIPLINE_FOCUS[input.discipline]}` : null,
    input.focusAreas.length ? `Focus this session on: ${input.focusAreas.join(", ")}. Most questions should target these areas.` : null,
    input.roomQuestions.length
      ? `The lecturer's standard questions. Mix some in naturally, rephrased for this project, and never repeat one already asked:\n${input.roomQuestions
          .slice(0, 25)
          .map((q) => `- [${q.area}] ${q.question}`)
          .join("\n")}`
      : null,
    input.team
      ? `Team defense. Members: ${input.team.names.join(", ")}. Address this question to ${input.team.addressTo} by first name at the start of the question.`
      : null,
    lastWasPresentation ? "The student has just given their opening presentation. React to it briefly, then ask about something specific they said or skipped." : null,
    "</session>",
  ]
    .filter(Boolean)
    .join("\n");

  const transcript = input.turns.length
    ? [
        "<transcript>",
        ...input.turns.map((t, i) => {
          const who = input.panel.find((p) => p.id === t.speaker)?.name ?? t.speaker;
          const to = t.addressed_to_name ? ` → ${t.addressed_to_name}` : "";
          const answer = t.skipped
            ? '<student_answer skipped="true">I don\'t know.</student_answer>'
            : `<student_answer seconds="${t.answer_seconds ?? 0}">${(t.answer ?? "").slice(0, 4000)}</student_answer>`;
          return `Q${i + 1} [${who}${to} | ${t.target_area}${t.follow_up ? " | follow-up" : ""}]: ${t.reaction ? `${t.reaction} ` : ""}${t.question}\n${answer}`;
        }),
        "</transcript>",
      ].join("\n")
    : "<transcript>(The defense is starting. No questions asked yet.)</transcript>";

  return `${session}\n\n${transcript}\n\nGive the next panel turn.`;
}

const MOCK_QUESTIONS = [
  { area: "Methodology", q: "How did you decide on the number of participants in your evaluation?" },
  { area: "Relevance and Contribution", q: "What does your project add that existing warning channels do not?" },
  { area: "Technical/System", q: "Walk me through what happens between a report being submitted and an alert being sent." },
  { area: "Limitations", q: "What is the biggest limitation of your evaluation, and how does it affect your conclusions?" },
  { area: "Findings and Recommendations", q: "Which of your recommendations would you implement first, and why?" },
] as const;

export function mockPanelTurn(input: PanelTurnInput): PanelTurn {
  const i = input.turns.length % MOCK_QUESTIONS.length;
  const m = MOCK_QUESTIONS[i]!;
  return {
    speaker: nextSpeaker(input.panel, input.turns),
    target_area: m.area,
    follow_up: false,
    reaction: input.turns.length ? "Thank you." : "",
    question: input.team ? `${input.team.addressTo}, ${m.q.charAt(0).toLowerCase()}${m.q.slice(1)}` : m.q,
  };
}

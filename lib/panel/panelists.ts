export type PanelistId = "mensah" | "owusu" | "asante" | "external";

export interface Panelist {
  id: PanelistId;
  name: string;
  title: string;
  role: string;
  focus: string;
  /** CSS colour token for the signature ring */
  ringVar: string;
  /** speechSynthesis tuning so each panelist sounds distinct */
  voice: { pitch: number; rate: number; preferLang: string[] };
}

export const DEFAULT_PANEL: Panelist[] = [
  {
    id: "mensah",
    name: "Dr. Mensah",
    title: "Dr.",
    role: "The Methodologist",
    focus: "Sampling, validity, reliability, data collection and analysis.",
    ringVar: "var(--panel-mensah)",
    voice: { pitch: 0.85, rate: 0.95, preferLang: ["en-GH", "en-NG", "en-GB"] },
  },
  {
    id: "owusu",
    name: "Prof. Owusu",
    title: "Prof.",
    role: "The Big Picture",
    focus: "Relevance, contribution, the 'so what?', Ghana and Africa context.",
    ringVar: "var(--panel-owusu)",
    voice: { pitch: 1.1, rate: 0.9, preferLang: ["en-GB", "en-ZA", "en-US"] },
  },
  {
    id: "asante",
    name: "Dr. Asante",
    title: "Dr.",
    role: "The Technical Examiner",
    focus: "System design, tools, architecture, security; analysis method for non-tech projects.",
    ringVar: "var(--panel-asante)",
    voice: { pitch: 1.0, rate: 1.05, preferLang: ["en-US", "en-GB"] },
  },
];

export const EXTERNAL_EXAMINER: Panelist = {
  id: "external",
  name: "External Examiner",
  title: "Dr.",
  role: "External Examiner",
  focus: "Standards across institutions; originality and rigour.",
  ringVar: "var(--panel-external)",
  voice: { pitch: 0.95, rate: 0.95, preferLang: ["en-GB"] },
};

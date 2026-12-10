export type PanelistId = "mensah" | "owusu" | "asante" | "external";

export interface Panelist {
  id: PanelistId;
  name: string;
  title: string;
  role: string;
  focus: string;
  /** CSS colour token for the signature ring */
  ringVar: string;
  /**
   * Voice casting for the device's speech engine. Natural voices are never pitch-shifted (that makes them
   * sound robotic), so distinctness comes from a different voice, accent and pace per panelist.
   */
  voice: { gender: "male" | "female"; rate: number; preferLang: string[] };
}

export const DEFAULT_PANEL: Panelist[] = [
  {
    id: "mensah",
    name: "Dr. Mensah",
    title: "Dr.",
    role: "The Methodologist",
    focus: "Sampling, validity, reliability, data collection and analysis.",
    ringVar: "var(--panel-mensah)",
    voice: { gender: "male", rate: 0.97, preferLang: ["en-GH", "en-NG", "en-KE", "en-GB"] },
  },
  {
    id: "owusu",
    name: "Prof. Owusu",
    title: "Prof.",
    role: "The Big Picture",
    focus: "Relevance, contribution, the 'so what?', Ghana and Africa context.",
    ringVar: "var(--panel-owusu)",
    voice: { gender: "male", rate: 0.92, preferLang: ["en-GB", "en-ZA", "en-NG", "en-US"] },
  },
  {
    id: "asante",
    name: "Dr. Asante",
    title: "Dr.",
    role: "The Technical Examiner",
    focus: "System design, tools, architecture, security; analysis method for non-tech projects.",
    ringVar: "var(--panel-asante)",
    voice: { gender: "female", rate: 1.02, preferLang: ["en-NG", "en-GH", "en-KE", "en-US", "en-GB"] },
  },
];

export const EXTERNAL_EXAMINER: Panelist = {
  id: "external",
  name: "External Examiner",
  title: "Dr.",
  role: "External Examiner",
  focus: "Standards across institutions; originality and rigour.",
  ringVar: "var(--panel-external)",
  voice: { gender: "female", rate: 0.96, preferLang: ["en-GB", "en-ZA", "en-US"] },
};

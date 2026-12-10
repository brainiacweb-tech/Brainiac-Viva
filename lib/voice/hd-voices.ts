import type { PanelistId } from "@/lib/panel/panelists";

/** Kokoro voices worth offering (quality grades from the model card; the rest sound noticeably worse). */
export const HD_VOICES = [
  { id: "af_heart", label: "Heart (US, warm)", gender: "female" },
  { id: "af_bella", label: "Bella (US, bright)", gender: "female" },
  { id: "af_nicole", label: "Nicole (US, soft)", gender: "female" },
  { id: "bf_emma", label: "Emma (British)", gender: "female" },
  { id: "af_kore", label: "Kore (US, calm)", gender: "female" },
  { id: "af_sarah", label: "Sarah (US)", gender: "female" },
  { id: "am_michael", label: "Michael (US, steady)", gender: "male" },
  { id: "am_fenrir", label: "Fenrir (US, deep)", gender: "male" },
  { id: "am_puck", label: "Puck (US, lively)", gender: "male" },
  { id: "bm_george", label: "George (British, formal)", gender: "male" },
  { id: "bm_fable", label: "Fable (British)", gender: "male" },
] as const;

export type HdVoiceId = (typeof HD_VOICES)[number]["id"];

export const DEFAULT_HD_CAST: Record<PanelistId, HdVoiceId> = {
  mensah: "am_michael",
  owusu: "bm_george",
  asante: "af_heart",
  external: "bf_emma",
};

/** Quantised model: about 92 MB, downloaded once per device and kept in the browser cache. */
export const HD_MODEL = { id: "onnx-community/Kokoro-82M-v1.0-ONNX", dtype: "q8" as const, approxMb: 92 };

const ENABLED_KEY = "bv-hd-voices";
const CAST_KEY = "bv-hd-cast";

export function hdEnabled() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(ENABLED_KEY) === "1";
}
export function setHdEnabled(on: boolean) {
  if (on) localStorage.setItem(ENABLED_KEY, "1");
  else localStorage.removeItem(ENABLED_KEY);
}

export function hdCast(): Record<PanelistId, HdVoiceId> {
  if (typeof window === "undefined") return DEFAULT_HD_CAST;
  try {
    const saved = JSON.parse(localStorage.getItem(CAST_KEY) ?? "{}") as Partial<Record<PanelistId, string>>;
    const valid = (v: unknown): v is HdVoiceId => HD_VOICES.some((h) => h.id === v);
    return Object.fromEntries(Object.entries(DEFAULT_HD_CAST).map(([k, d]) => [k, valid(saved[k as PanelistId]) ? saved[k as PanelistId] : d])) as Record<PanelistId, HdVoiceId>;
  } catch {
    return DEFAULT_HD_CAST;
  }
}
export function setHdCast(cast: Record<PanelistId, HdVoiceId>) {
  localStorage.setItem(CAST_KEY, JSON.stringify(cast));
}

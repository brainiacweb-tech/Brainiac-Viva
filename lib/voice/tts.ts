"use client";
import type { Panelist } from "@/lib/panel/panelists";

let voices: SpeechSynthesisVoice[] = [];
function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  if (!voices.length) voices = window.speechSynthesis.getVoices();
  return voices;
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    voices = window.speechSynthesis.getVoices();
  };
}

export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Pick a distinct English voice per panelist (by preferred accents, then a stable index). */
function voiceFor(p: Panelist, index: number) {
  const english = loadVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  for (const lang of p.voice.preferLang) {
    const match = english.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
    if (match.length) return match[index % match.length];
  }
  return english[index % Math.max(1, english.length)];
}

export function speak(text: string, panelist: Panelist, index: number, handlers: { onEnd?: () => void } = {}) {
  if (!ttsSupported() || !text.trim()) {
    handlers.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = voiceFor(panelist, index);
  if (v) u.voice = v;
  u.pitch = panelist.voice.pitch;
  u.rate = panelist.voice.rate;
  let ended = false;
  const done = () => {
    if (ended) return;
    ended = true;
    handlers.onEnd?.();
  };
  u.onend = done;
  u.onerror = done;
  // Some Android browsers never fire onend: fall back to a length-based timeout.
  setTimeout(done, Math.min(30_000, 1500 + text.split(/\s+/).length * 420));
  synth.speak(u);
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

"use client";
import type { Panelist, PanelistId } from "@/lib/panel/panelists";
import { hdCast, hdEnabled } from "./hd-voices";
import { hdStatus, loadHd, synthHd } from "./kokoro-client";

/*
 * Two engines:
 *  1. HD voices: the open-source Kokoro model running on this device (opt-in download, see Settings).
 *  2. Device voices: the browser's speechSynthesis, picking the most natural voices installed.
 * Captions are always on screen, so a voice failing never blocks the defense.
 */

// ---------- Device voices ----------

let voices: SpeechSynthesisVoice[] = [];
const cast = new Map<PanelistId, SpeechSynthesisVoice>();
function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  if (!voices.length) voices = window.speechSynthesis.getVoices();
  return voices;
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    voices = window.speechSynthesis.getVoices();
    cast.clear();
  };
}

export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

const MALE = /\b(male|david|mark|george|ryan|thomas|guy|andrew|brian|christopher|eric|roger|steffan|abeo|chilemba|elimu|luke|william|daniel|arthur|oliver|rishi|aaron|fred|alex|tom|james|liam|connor|mitchell|prabhat|wayne|neil|ken|duncan)\b/i;
const FEMALE = /\b(female|zira|hazel|susan|sonia|libby|maisie|aria|jenny|ava|emma|michelle|ana|ezinne|asilia|imani|leah|natasha|clara|samantha|karen|moira|tessa|fiona|victoria|kate|serena|emily|jane|nancy|sara|molly|neerja|rosa|yan|catherine)\b/i;

/** Higher is better: neural "Natural"/"Online" voices beat old desktop and eSpeak voices by a mile. */
function score(v: SpeechSynthesisVoice, p: Panelist) {
  let s = 0;
  const n = v.name;
  if (/natural|neural|online/i.test(n)) s += 60;
  if (/premium|enhanced|wavenet|studio/i.test(n)) s += 35;
  if (/google/i.test(n)) s += 25;
  if (!v.localService) s += 10;
  if (/espeak|compact|robot|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar/i.test(n)) s -= 100;
  const lang = v.lang.replace("_", "-").toLowerCase();
  const pref = p.voice.preferLang.findIndex((l) => l.toLowerCase() === lang);
  if (pref >= 0) s += 30 - pref * 6;
  const male = MALE.test(n);
  const female = FEMALE.test(n);
  if ((p.voice.gender === "male" && male && !female) || (p.voice.gender === "female" && female && !male)) s += 25;
  if ((p.voice.gender === "male" && female && !male) || (p.voice.gender === "female" && male && !female)) s -= 40;
  return s;
}

/** Casts the best unused English voice for this panelist (so two judges never share a voice if avoidable). */
function voiceFor(p: Panelist) {
  const hit = cast.get(p.id);
  if (hit) return hit;
  const english = loadVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (!english.length) return undefined;
  const taken = new Set([...cast.values()].map((v) => v.voiceURI));
  const ranked = english.map((v) => ({ v, s: score(v, p) - (taken.has(v.voiceURI) ? 80 : 0) })).sort((a, b) => b.s - a.s);
  const chosen = ranked[0]?.v;
  if (!chosen) return undefined;
  cast.set(p.id, chosen);
  return chosen;
}

/** Sentence-sized pieces: Chrome stops long utterances after ~15 s, and short pieces get natural pauses. */
export function chunk(text: string, max = 220): string[] {
  const parts = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?…])\s+(?=[A-Z0-9"'“(])/);
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    const last = out.at(-1);
    if (last && last.length + part.length < 60) out[out.length - 1] = `${last} ${part}`;
    else if (part.length <= max) out.push(part);
    else out.push(...(part.match(new RegExp(`.{1,${max}}(?:,\\s|\\s|$)`, "g")) ?? [part]).map((s) => s.trim()).filter(Boolean));
  }
  return out;
}

// ---------- HD voices (Kokoro) ----------

let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let token = 0;

function audioCtx() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
/** Call inside a tap/click handler: browsers only let audio start from a user gesture. */
export function unlockAudio() {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return;
  audioCtx();
}
// Also unlock on every tap or key press until audio is running (cheap, and covers the defense room).
if (typeof window !== "undefined") {
  const unlock = () => {
    unlockAudio();
    if (ctx?.state === "running") {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    }
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

function play(audio: Float32Array, sampleRate: number, my: number) {
  return new Promise<void>((resolve) => {
    if (my !== token) return resolve();
    const c = audioCtx();
    const buf = c.createBuffer(1, audio.length, sampleRate);
    buf.copyToChannel(audio as Float32Array<ArrayBuffer>, 0);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    // If audio is blocked or the tab is hidden, onended may never fire: never wait longer than the clip.
    const guard = setTimeout(resolve, (audio.length / sampleRate) * 1000 + 1500);
    src.onended = () => {
      clearTimeout(guard);
      resolve();
    };
    source = src;
    src.start();
  });
}

/** Voices `text` with Kokoro, generating the next sentence while the current one plays. */
async function speakHd(text: string, p: Panelist, my: number, onStart: () => boolean) {
  if (hdStatus() !== "ready") await loadHd();
  const voice = hdCast()[p.id];
  const pieces = chunk(text);
  const jobs = pieces.map((t) => synthHd(t, voice, p.voice.rate));
  let started = false;
  for (const job of jobs) {
    const { audio, sampleRate } = await job;
    if (my !== token) return;
    if (!started) {
      started = true;
      if (!onStart()) return; // the device voice already took over
    }
    await play(audio, sampleRate, my);
    if (my !== token) return;
  }
}

/** Plays a single line in a given HD voice (Settings preview). */
export async function previewHd(text: string, voice: string) {
  const my = ++token;
  stopAudio();
  if (hdStatus() !== "ready") await loadHd();
  const t0 = performance.now();
  const { audio, sampleRate } = await synthHd(text, voice, 1);
  const ms = Math.round(performance.now() - t0);
  await play(audio, sampleRate, my);
  return { ms, seconds: audio.length / sampleRate };
}

function stopAudio() {
  try {
    source?.stop();
  } catch {
    /* already stopped */
  }
  source = null;
}

// ---------- Public API ----------

function speakDevice(text: string, p: Panelist, my: number, done: () => void) {
  if (!ttsSupported()) return done();
  const synth = window.speechSynthesis;
  const v = voiceFor(p);
  const pieces = chunk(text);
  let i = 0;
  const next = () => {
    if (my !== token) return;
    const piece = pieces[i];
    if (piece === undefined) return done();
    const u = new SpeechSynthesisUtterance(piece);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.rate = p.voice.rate;
    u.pitch = 1; // pitch-shifting is what made the old voices sound robotic
    let fired = false;
    const go = () => {
      if (fired) return;
      fired = true;
      i++;
      next();
    };
    u.onend = go;
    u.onerror = go;
    // Some Android browsers never fire onend: fall back to a length-based timeout.
    setTimeout(go, 1500 + piece.split(/\s+/).length * 450);
    synth.speak(u);
  };
  next();
}

export function speak(text: string, panelist: Panelist, _index: number, handlers: { onEnd?: () => void } = {}) {
  stopSpeaking();
  const my = token;
  let ended = false;
  const done = () => {
    if (ended) return;
    ended = true;
    if (my === token) handlers.onEnd?.();
  };
  if (!text.trim()) return done();

  if (hdEnabled()) {
    // If the HD voice hasn't started within 12 s (slow phone, model missing), use the device voice instead.
    let mode: "waiting" | "hd" | "device" = "waiting";
    const toDevice = () => {
      if (mode !== "waiting" || my !== token) return;
      mode = "device";
      speakDevice(text, panelist, my, done);
    };
    const fallback = setTimeout(toDevice, 12_000);
    speakHd(text, panelist, my, () => {
      if (mode !== "waiting") return false;
      mode = "hd";
      clearTimeout(fallback);
      return true;
    })
      .then(() => {
        if (mode === "hd") done();
      })
      .catch(() => {
        clearTimeout(fallback);
        toDevice();
      });
    return;
  }
  speakDevice(text, panelist, my, done);
}

export function stopSpeaking() {
  token++;
  stopAudio();
  if (ttsSupported()) window.speechSynthesis.cancel();
}

/** The device voice each judge gets on this browser (shown in Settings). */
export function deviceVoiceName(p: Panelist) {
  return voiceFor(p)?.name ?? null;
}

"use client";
import { HD_MODEL } from "./hd-voices";

type Status = "idle" | "loading" | "ready" | "error";
type Progress = { loaded: number; total: number };

let worker: Worker | null = null;
let status: Status = "idle";
let readyPromise: Promise<void> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (v: { audio: Float32Array; sampleRate: number; ms: number }) => void; reject: (e: Error) => void }>();
const files = new Map<string, Progress>();
let progressListener: ((p: Progress) => void) | null = null;

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./kokoro.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data as
      | { type: "progress"; file: string; loaded: number; total: number }
      | { type: "audio"; id: number; audio: Float32Array; sampleRate: number; ms: number }
      | { type: "error"; id: number; message: string };
    if (m.type === "progress") {
      files.set(m.file, { loaded: m.loaded, total: m.total });
      let loaded = 0;
      let total = 0;
      for (const f of files.values()) {
        loaded += f.loaded;
        total += f.total;
      }
      progressListener?.({ loaded, total });
    } else if (m.type === "audio") {
      if (process.env.NODE_ENV !== "production") console.debug(`[hd-voice] ${m.ms} ms for ${(m.audio.length / m.sampleRate).toFixed(1)} s of speech (isolated: ${self.crossOriginIsolated})`);
      pending.get(m.id)?.resolve({ audio: m.audio, sampleRate: m.sampleRate, ms: m.ms });
      pending.delete(m.id);
    } else if (m.type === "error") {
      pending.get(m.id)?.reject(new Error(m.message));
      pending.delete(m.id);
    }
  };
  return worker;
}

export const hdStatus = () => status;

/** Downloads (first time) or loads from the browser cache, then warms the model up. */
export function loadHd(onProgress?: (p: Progress) => void): Promise<void> {
  if (onProgress) progressListener = onProgress;
  if (readyPromise) return readyPromise;
  status = "loading";
  const w = getWorker();
  readyPromise = new Promise<void>((resolve, reject) => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "ready") {
        if (process.env.NODE_ENV !== "production") console.debug(`[hd-voice] ready, ${e.data.threads} thread(s), webgpu: ${"gpu" in navigator}`);
        w.removeEventListener("message", onMsg);
        status = "ready";
        resolve();
      } else if (e.data?.type === "load-error") {
        w.removeEventListener("message", onMsg);
        status = "error";
        readyPromise = null;
        reject(new Error(e.data.message));
      }
    };
    w.addEventListener("message", onMsg);
    w.postMessage({ type: "load", model: HD_MODEL.id, dtype: HD_MODEL.dtype });
  });
  return readyPromise;
}

export function synthHd(text: string, voice: string, speed = 1) {
  const id = nextId++;
  const w = getWorker();
  return new Promise<{ audio: Float32Array; sampleRate: number; ms: number }>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w.postMessage({ type: "speak", id, text, voice, speed });
  });
}

/** True if the model files are already in this browser's cache (no download needed). */
export async function hdCached(): Promise<boolean> {
  try {
    if (!("caches" in window)) return false;
    const cache = await caches.open("transformers-cache");
    const keys = await cache.keys();
    return keys.some((k) => k.url.includes("Kokoro-82M") && k.url.includes(".onnx"));
  } catch {
    return false;
  }
}

/** Frees the space: stops the worker and deletes the cached model files. */
export async function removeHd() {
  worker?.terminate();
  worker = null;
  readyPromise = null;
  status = "idle";
  files.clear();
  for (const p of pending.values()) p.reject(new Error("Removed"));
  pending.clear();
  try {
    const cache = await caches.open("transformers-cache");
    for (const k of await cache.keys()) if (k.url.includes("Kokoro-82M")) await cache.delete(k);
  } catch {
    /* ignore */
  }
}

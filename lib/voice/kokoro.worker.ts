/// <reference lib="webworker" />
/**
 * Runs the open-source Kokoro voice model (Apache-2.0) off the main thread, so the defense room never freezes
 * while a question is being voiced. Nothing leaves the device: text in, audio out.
 */
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";

// Use several CPU cores when the page is cross-origin isolated (see next.config.ts headers).
const onnx = env.backends.onnx as { wasm?: { numThreads?: number } };
if (onnx.wasm && self.crossOriginIsolated) onnx.wasm.numThreads = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));

type In = { type: "load"; model: string; dtype: "q8" } | { type: "speak"; id: number; text: string; voice: string; speed: number };

let tts: KokoroTTS | null = null;
let loading: Promise<KokoroTTS> | null = null;
const queue: Extract<In, { type: "speak" }>[] = [];
let busy = false;

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg, transfer);

async function load(model: string, dtype: "q8") {
  if (tts) return tts;
  loading ??= KokoroTTS.from_pretrained(model, {
    dtype,
    device: "wasm",
    progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status === "progress" && p.file && p.total) post({ type: "progress", file: p.file, loaded: p.loaded ?? 0, total: p.total });
    },
  }).then((m) => (tts = m));
  return loading;
}

async function drain() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const job = queue.shift()!;
    try {
      if (!tts) throw new Error("Model not loaded");
      const t0 = performance.now();
      const out = await tts.generate(job.text, { voice: job.voice as "af_heart", speed: job.speed });
      const audio = out.audio as Float32Array;
      post({ type: "audio", id: job.id, audio, sampleRate: out.sampling_rate, ms: Math.round(performance.now() - t0) }, [audio.buffer]);
    } catch (e) {
      post({ type: "error", id: job.id, message: e instanceof Error ? e.message : "Voice failed" });
    }
  }
  busy = false;
}

self.addEventListener("message", async (e: MessageEvent<In>) => {
  const msg = e.data;
  if (msg.type === "load") {
    try {
      await load(msg.model, msg.dtype);
      post({ type: "ready", threads: onnx.wasm?.numThreads ?? 1 });
    } catch (err) {
      loading = null;
      post({ type: "load-error", message: err instanceof Error ? err.message : "Couldn't load the voice model" });
    }
  } else if (msg.type === "speak") {
    queue.push(msg);
    void drain();
  }
});

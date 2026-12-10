"use client";
import { create } from "zustand";
import type { PanelistId } from "@/lib/panel/panelists";

export interface UITurn {
  idx: number;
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

export type RoomStatus = "idle" | "thinking" | "speaking" | "answering" | "submitting" | "paused" | "done" | "error";

interface State {
  status: RoomStatus;
  resumeTo: RoomStatus;
  turns: UITurn[];
  live: { speaker?: PanelistId; reaction: string; question: string } | null;
  error: string | null;
  answerSeconds: number;
  sessionSeconds: number;
  interrupted: boolean;
  skips: number;
  init: (turns: UITurn[], sessionSeconds: number) => void;
  set: (p: Partial<State>) => void;
  pushTurn: (t: UITurn) => void;
  answerLast: (answer: string | null, seconds: number, skipped: boolean) => void;
  tick: () => void;
}

export const useDefense = create<State>((set) => ({
  status: "idle",
  resumeTo: "answering",
  turns: [],
  live: null,
  error: null,
  answerSeconds: 0,
  sessionSeconds: 0,
  interrupted: false,
  skips: 0,
  init: (turns, sessionSeconds) =>
    set({ turns, sessionSeconds, status: "idle", live: null, error: null, answerSeconds: 0, interrupted: false, skips: turns.filter((t) => t.skipped).length }),
  set: (p) => set(p),
  pushTurn: (t) => set((s) => ({ turns: [...s.turns, t], live: null, answerSeconds: 0, interrupted: false })),
  answerLast: (answer, seconds, skipped) =>
    set((s) => {
      const turns = [...s.turns];
      const last = turns.at(-1);
      if (last) turns[turns.length - 1] = { ...last, answer, answer_seconds: seconds, skipped };
      return { turns, skips: s.skips + (skipped ? 1 : 0) };
    }),
  tick: () =>
    set((s) => {
      if (s.status === "paused" || s.status === "done" || s.status === "idle") return s;
      return { sessionSeconds: s.sessionSeconds + 1, answerSeconds: s.status === "answering" ? s.answerSeconds + 1 : s.answerSeconds };
    }),
}));

/** Parses a Server-Sent Events response into JSON events. */
export async function* readEvents<T>(res: Response): AsyncGenerator<T> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (line) yield JSON.parse(line.slice(6)) as T;
    }
  }
}

export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

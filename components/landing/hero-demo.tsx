"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Mic, Timer } from "lucide-react";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { SpeakingBars } from "@/components/panel/speaking-bars";
import { DEFAULT_PANEL, type PanelistId } from "@/lib/panel/panelists";
import { cn } from "@/lib/utils";

type Beat =
  | { kind: "ask"; who: PanelistId; text: string }
  | { kind: "answer"; text: string }
  | { kind: "confer" };

// Illustrative script based on the clearly-labelled demo project (flood alerts in Kumasi).
const SCRIPT: Beat[] = [
  { kind: "ask", who: "mensah", text: "You surveyed 120 residents. How did you arrive at that sample size?" },
  { kind: "answer", text: "We used Yamane's formula on the two flood-prone communities in our study area…" },
  { kind: "confer" },
  { kind: "ask", who: "owusu", text: "Good. Now the 'so what' — how does this help a trader at Kejetia when the rains come?" },
  { kind: "answer", text: "She gets an SMS alert about 40 minutes before the drains overflow, so she can move her goods." },
  { kind: "confer" },
  { kind: "ask", who: "asante", text: "Let me stop you there. What happens to those alerts when the network goes down in a storm?" },
  { kind: "answer", text: "That's a limitation we acknowledged in Chapter 5 — we recommend a USSD fallback…" },
  { kind: "confer" },
];

function lastAskAt(i: number): Extract<Beat, { kind: "ask" }> {
  for (let k = i; k >= 0; k--) {
    const b = SCRIPT[k]!;
    if (b.kind === "ask") return b;
  }
  return SCRIPT[0] as Extract<Beat, { kind: "ask" }>;
}

function useTypewriter(text: string, run: boolean, speed = 28) {
  const [n, setN] = useState(run ? 0 : text.length);
  useEffect(() => {
    if (!run) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), speed);
    return () => clearInterval(id);
  }, [text, run, speed]);
  return { shown: text.slice(0, n), done: n >= text.length };
}

export function HeroDemo() {
  // Read reduced-motion only after mount so server and first client render match.
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && !!prefersReduced;
  const [i, setI] = useState(0);
  const beat = SCRIPT[i]!;
  const lastAsk = lastAskAt(i);

  const typingText = beat.kind === "ask" ? beat.text : beat.kind === "answer" ? beat.text : "";
  const { shown, done } = useTypewriter(typingText, !reduce && beat.kind !== "confer", beat.kind === "answer" ? 22 : 30);

  useEffect(() => {
    if (reduce) return;
    const hold = beat.kind === "confer" ? 1800 : done ? 1600 : null;
    if (hold === null) return;
    const t = setTimeout(() => setI((v) => (v + 1) % SCRIPT.length), hold);
    return () => clearTimeout(t);
  }, [beat, done, reduce]);

  const speaking = beat.kind === "ask" ? beat.who : null;
  const question = beat.kind === "ask" ? shown : lastAsk.text;
  const answer = beat.kind === "answer" ? shown : null;
  const asker = DEFAULT_PANEL.find((p) => p.id === lastAsk.who)!;

  return (
    <div
      className="relative mx-auto w-full max-w-[400px] rounded-[2rem] border bg-card p-4 shadow-[0_30px_80px_-30px_rgba(110,22,48,0.45)] sm:p-5"
      role="img"
      aria-label="Animated preview: three AI panelists take turns asking a student questions about their project in a mock defense."
    >
      <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="size-2 rounded-full bg-danger" /> Mock defense · Standard
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Timer className="size-3.5" /> 06:42
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {DEFAULT_PANEL.map((p) => {
          const active = speaking === p.id || (beat.kind !== "ask" && lastAsk.who === p.id && beat.kind === "answer");
          const isSpeaking = speaking === p.id;
          return (
            <div
              key={p.id}
              className={cn(
                "flex flex-col items-center rounded-2xl border px-1.5 py-3 text-center transition-all duration-300",
                isSpeaking ? "border-accent bg-accent/10 shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_25%,transparent)]" : active ? "border-border" : "opacity-70",
              )}
            >
              <div className="relative size-12 rounded-full p-[3px]" style={{ background: p.ringVar }}>
                <div className="size-full overflow-hidden rounded-full bg-card">
                  <PanelistAvatar id={p.id} />
                </div>
                {isSpeaking && <span className="absolute -inset-1 -z-10 animate-pulse rounded-full bg-accent/40 blur-md" />}
              </div>
              <span className="mt-2 text-[0.72rem] font-semibold leading-tight">{p.name}</span>
              <span className="text-[0.64rem] leading-tight text-muted-foreground">{p.role.replace("The ", "")}</span>
              <SpeakingBars active={isSpeaking && !done} className="mt-1.5" />
            </div>
          );
        })}
      </div>

      <div className="mt-4 min-h-[188px] space-y-3">
        <AnimatePresence mode="wait">
          {beat.kind === "confer" ? (
            <motion.div
              key="confer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-[188px] flex-col items-center justify-center gap-2 text-small text-muted-foreground"
            >
              <span className="flex gap-1.5" aria-hidden>
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-2 animate-confer rounded-full bg-primary" style={{ animationDelay: `${d * 0.2}s` }} />
                ))}
              </span>
              The panel is conferring…
            </motion.div>
          ) : (
            <motion.div key={`q-${lastAsk.text}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="rounded-2xl rounded-tl-sm bg-secondary px-4 py-3">
                <p className="mb-1 text-xs font-semibold" style={{ color: asker.ringVar }}>
                  {asker.name}
                </p>
                <p className="text-small leading-relaxed">
                  {question}
                  {beat.kind === "ask" && !done && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-foreground" />}
                </p>
              </div>
              {answer !== null && (
                <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-primary-foreground">
                  <p className="mb-1 text-xs font-semibold opacity-80">You</p>
                  <p className="text-small leading-relaxed">{answer}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <div className="flex h-11 flex-1 items-center rounded-full border bg-background px-4 text-small text-muted-foreground">
          Type or hold to answer…
        </div>
        <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground">
          <Mic className="size-5" aria-hidden />
        </span>
      </div>
    </div>
  );
}

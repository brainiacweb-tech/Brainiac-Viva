"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  CircleHelp,
  Flag,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat2,
  Send,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { SpeakingBars } from "@/components/panel/speaking-bars";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { INTERRUPT_AFTER_SECONDS, STRICTNESS_LABEL, type Strictness } from "@/lib/panel/config";
import type { Panelist, PanelistId } from "@/lib/panel/panelists";
import { hdEnabled } from "@/lib/voice/hd-voices";
import { loadHd } from "@/lib/voice/kokoro-client";
import { speak, stopSpeaking } from "@/lib/voice/tts";
import { useRecognition } from "@/lib/voice/use-recognition";
import { useReducedMotionSafe } from "@/lib/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { fmtClock, readEvents, useDefense, type UITurn } from "./store";

type Ev =
  | { type: "thinking" }
  | { type: "delta"; speaker?: string; reaction: string; question: string }
  | { type: "turn"; turn: UITurn }
  | { type: "done" }
  | { type: "error"; message: string };

export interface DefenseDriver {
  next: (body: { answer?: string; seconds?: number; skipped?: boolean }, turns: UITurn[]) => Promise<Response>;
}

interface Props {
  title: string;
  panel: Panelist[];
  strictness: Strictness;
  totalTurns: number;
  initialTurns: UITurn[];
  initialSeconds: number;
  voiceOn: boolean;
  mode: "type" | "voice";
  driver: DefenseDriver;
  onFinish: (turns: UITurn[]) => Promise<void> | void;
  exitHref: string;
  timeLimitMinutes?: number | null;
}

const ENCOURAGE = [
  "Chale, breathe. You know this project better than anyone.",
  "Take a second. Answer the question that was asked, not a bigger one.",
  "Short and specific beats long and vague.",
];

export function DefenseRoom(props: Props) {
  const { panel, driver, totalTurns } = props;
  const s = useDefense();
  const reduce = useReducedMotionSafe();
  const [voice, setVoice] = useState(props.voiceOn);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const rec = useRecognition();
  const holdStart = useRef(0);
  const started = useRef(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  // The last request, so "Try again" resends the same answer instead of an empty one.
  const lastBody = useRef<{ answer?: string; seconds?: number; skipped?: boolean }>({});
  // Limits (free demo used up, plan limits) can't be fixed by retrying; hide "Try again" for them.
  const [retryable, setRetryable] = useState(true);

  const byId = useCallback((id?: string) => panel.find((p) => p.id === id), [panel]);
  const current = s.turns.at(-1);
  const open = current && current.answer === null && !current.skipped ? current : null;
  const asked = s.turns.length;
  const liveSpeaker = s.live?.speaker ?? (s.status === "speaking" || s.status === "answering" ? current?.speaker : undefined);

  // Load the HD voice model as the room opens, so the first question doesn't wait for it.
  useEffect(() => {
    if (voice && hdEnabled()) loadHd().catch(() => {});
  }, [voice]);

  // Speech-to-text writes into the answer box.
  useEffect(() => {
    if (rec.listening || rec.finalText) setDraft(rec.text);
  }, [rec.text, rec.listening, rec.finalText]);

  const say = useCallback(
    (text: string, speaker: PanelistId, then?: () => void) => {
      const p = byId(speaker);
      if (!voice || !p) return then?.();
      speak(text, p, panel.indexOf(p), { onEnd: then });
    },
    [voice, byId, panel],
  );

  const request = useCallback(
    async (body: { answer?: string; seconds?: number; skipped?: boolean }) => {
      const st = useDefense.getState();
      lastBody.current = body;
      setRetryable(true);
      st.set({ status: "thinking", error: null, live: null });
      try {
        const res = await driver.next(body, useDefense.getState().turns);
        if (!res.ok || !res.body) {
          if ([401, 402, 403].includes(res.status)) setRetryable(false);
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error ?? "The panel couldn't continue. Try again.");
        }
        for await (const ev of readEvents<Ev>(res)) {
          if (ev.type === "delta") {
            const sp = panel.some((p) => p.id === ev.speaker) ? (ev.speaker as PanelistId) : undefined;
            useDefense.getState().set({ live: { speaker: sp, reaction: ev.reaction, question: ev.question } });
          } else if (ev.type === "turn") {
            const t: UITurn = { ...ev.turn, answer: null, answer_seconds: null, skipped: false };
            useDefense.getState().pushTurn(t);
            useDefense.getState().set({ status: "speaking" });
            say(`${t.reaction ? `${t.reaction} ` : ""}${t.question}`, t.speaker, () => {
              if (useDefense.getState().status === "speaking") useDefense.getState().set({ status: "answering" });
            });
            if (!voice) useDefense.getState().set({ status: "answering" });
            setTimeout(() => textRef.current?.focus({ preventScroll: true }), 50);
          } else if (ev.type === "done") {
            useDefense.getState().set({ status: "done", live: null });
          } else if (ev.type === "error") {
            throw new Error(ev.message);
          }
        }
      } catch (err) {
        useDefense.getState().set({ status: "error", error: err instanceof Error ? err.message : "Something went wrong.", live: null });
      }
    },
    [driver, panel, say, voice],
  );

  // Start or resume.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    s.init(props.initialTurns, props.initialSeconds);
    const last = props.initialTurns.at(-1);
    if (last && last.answer === null && !last.skipped) useDefense.getState().set({ status: "answering" });
    else if (props.initialTurns.length >= totalTurns) useDefense.getState().set({ status: "done" });
    else void request({});
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clocks
  useEffect(() => {
    const t = setInterval(() => useDefense.getState().tick(), 1000);
    return () => clearInterval(t);
  }, []);

  // Hard Prof cuts in on long answers, once per question.
  useEffect(() => {
    if (props.strictness !== "hard" || s.status !== "answering" || s.interrupted || !open) return;
    if (s.answerSeconds >= INTERRUPT_AFTER_SECONDS) {
      s.set({ interrupted: true });
      const line = "Let me stop you there. In one sentence: what is your answer?";
      setNote(`${byId(open.speaker)?.name ?? "The panel"}: “${line}”`);
      say(line, open.speaker);
    }
  }, [s, open, props.strictness, byId, say]);

  const submit = (skipped = false) => {
    if (!open || s.status !== "answering") return;
    const text = draft.trim();
    if (!skipped && text.length < 2) {
      setNote("Type or say your answer first, or tap “I don't know”.");
      return;
    }
    rec.stop();
    stopSpeaking();
    const seconds = s.answerSeconds;
    s.answerLast(skipped ? null : text, seconds, skipped);
    setDraft("");
    rec.reset();
    setNote(skipped ? "That's okay. Saying “I don't know” honestly beats bluffing. It counts, and the verdict will show you a better answer." : null);
    void request(skipped ? { skipped: true, seconds } : { answer: text, seconds });
  };

  const finish = async () => {
    if (finishing) return;
    if (s.status !== "done" && !confirm("End the defense now and get your verdict? Unanswered questions won't count.")) return;
    setFinishing(true);
    rec.stop();
    stopSpeaking();
    try {
      await props.onFinish(useDefense.getState().turns);
    } catch {
      setFinishing(false);
    }
  };

  const togglePause = () => {
    if (s.status === "paused") s.set({ status: s.resumeTo });
    else if (s.status === "answering" || s.status === "speaking") {
      stopSpeaking();
      rec.stop();
      s.set({ resumeTo: "answering", status: "paused" });
    }
  };

  const onMicDown = () => {
    holdStart.current = Date.now();
    if (!rec.listening) {
      stopSpeaking();
      rec.start();
    }
  };
  const onMicUp = () => {
    // Held (push-to-talk): stop on release. Tapped: keep listening until tapped again.
    if (Date.now() - holdStart.current > 450) rec.stop();
  };
  const onMicClick = () => {
    if (rec.listening && Date.now() - holdStart.current < 450 && holdStart.current !== 0) return;
    if (rec.listening) rec.stop();
  };

  const shownQ = s.live ?? (current ? { speaker: current.speaker, reaction: current.reaction, question: current.question } : null);
  const asker = byId(shownQ?.speaker);
  const overTime = props.timeLimitMinutes ? s.sessionSeconds > props.timeLimitMinutes * 60 : false;

  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col px-3 pb-6 pt-3 sm:px-6">
      {/* Top bar */}
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="Leave the defense room">
          <Link href={props.exitHref}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-small font-semibold">{props.title}</p>
          <p className="text-xs text-muted-foreground">
            {STRICTNESS_LABEL[props.strictness]} · Question {Math.min(Math.max(asked, 1), totalTurns)} of {totalTurns}
          </p>
        </div>
        <span className={cn("hidden items-center gap-1 rounded-full border px-3 py-1.5 text-small tabular-nums sm:inline-flex", overTime && "border-danger/50 text-danger")} aria-label="Session time">
          <Timer className="size-4" aria-hidden /> {fmtClock(s.sessionSeconds)}
        </span>
        <Button variant="ghost" size="icon" onClick={() => { if (voice) stopSpeaking(); setVoice(!voice); }} aria-pressed={!voice} aria-label={voice ? "Mute panel voices" : "Unmute panel voices"}>
          {voice ? <Volume2 /> : <VolumeX />}
        </Button>
        <Button variant="ghost" size="icon" onClick={togglePause} aria-label={s.status === "paused" ? "Resume" : "Pause"} disabled={!["answering", "speaking", "paused"].includes(s.status)}>
          {s.status === "paused" ? <Play /> : <Pause />}
        </Button>
      </div>

      {/* Progress */}
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={totalTurns} aria-valuenow={asked} aria-label="Questions asked">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(Math.min(asked, totalTurns) / totalTurns) * 100}%` }} />
      </div>

      {/* Panel */}
      <ul className={cn("mt-5 grid gap-2 sm:gap-4", panel.length === 4 ? "grid-cols-4" : "grid-cols-3")} aria-label="Panel">
        {panel.map((p) => {
          const active = liveSpeaker === p.id && s.status !== "thinking";
          const talking = active && (s.status === "speaking" || Boolean(s.live));
          return (
            <li key={p.id}>
              <div
                className={cn(
                  "flex flex-col items-center rounded-2xl border bg-card p-2 text-center transition sm:p-4",
                  active ? "border-accent/70 shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_30%,transparent),0_12px_40px_-12px_color-mix(in_oklab,var(--accent)_60%,transparent)]" : "opacity-80",
                )}
              >
                <div className={cn("relative size-12 rounded-full p-[3px] sm:size-20", s.status === "thinking" && !reduce && "animate-confer")} style={{ background: p.ringVar, animationDelay: `${panel.indexOf(p) * 0.2}s` }}>
                  <div className="size-full overflow-hidden rounded-full bg-card">
                    <PanelistAvatar id={p.id} title={p.name} />
                  </div>
                </div>
                <p className="mt-2 line-clamp-1 text-[0.72rem] font-semibold leading-tight sm:text-small">{p.name}</p>
                <p className="hidden text-xs text-muted-foreground sm:block">{p.role}</p>
                <SpeakingBars active={talking} className="mt-1.5" />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Stage */}
      <section className="mt-5 flex-1" aria-label="Current question">
        <AnimatePresence mode="wait">
          {s.status === "thinking" && !s.live?.question ? (
            <motion.div key="confer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-dashed bg-card/50 p-6 text-center">
              <div className="flex gap-1.5" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-2.5 rounded-full bg-primary animate-confer" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
              <p className="mt-3 text-small text-muted-foreground" aria-live="polite">
                {asked === 0 ? "The panel is taking their seats…" : "The panel is conferring…"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{ENCOURAGE[asked % ENCOURAGE.length]}</p>
            </motion.div>
          ) : shownQ ? (
            <motion.div key={`q${asked}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border bg-card p-4 sm:p-6">
              <p className="flex items-center gap-2 text-small font-semibold" style={{ color: asker?.ringVar }}>
                {asker?.name ?? "Panel"}
                <span className="font-normal text-muted-foreground">· {asker?.role}</span>
                {current?.follow_up && !s.live && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs text-foreground">Follow-up</span>}
              </p>
              <div aria-live="polite" aria-atomic="false">
                {shownQ.reaction && <p className="mt-2 text-muted-foreground">{shownQ.reaction}</p>}
                <p className="mt-2 font-display text-[1.2rem] leading-snug sm:text-[1.4rem]">
                  {shownQ.question}
                  {s.live && <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-accent align-middle" aria-hidden />}
                </p>
              </div>
              {current?.target_area && !s.live && <p className="mt-3 text-xs text-muted-foreground">Area: {current.target_area}</p>}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {note && (
          <Alert className="mt-3" tone="info">
            {note}
          </Alert>
        )}
        {s.status === "error" && (
          <Alert className="mt-3" tone="error">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{s.error}</span>
              {retryable && (
                <Button size="sm" variant="outline" onClick={() => void request(lastBody.current)}>
                  Try again
                </Button>
              )}
            </div>
          </Alert>
        )}

        {/* Answer */}
        {s.status !== "done" && (
          <div className="mt-4 rounded-2xl border bg-card p-3 sm:p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <label htmlFor="answer" className="font-medium text-foreground">
                Your answer
              </label>
              <span className={cn("inline-flex items-center gap-1 tabular-nums", s.answerSeconds > INTERRUPT_AFTER_SECONDS && "text-warning")}>
                <Timer className="size-3.5" aria-hidden /> {fmtClock(s.answerSeconds)}
              </span>
            </div>
            <Textarea
              id="answer"
              ref={textRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
              }}
              disabled={s.status !== "answering"}
              placeholder={rec.listening ? "Listening… speak your answer" : props.mode === "voice" && rec.supported ? "Hold the mic and speak, or type here" : "Type your answer (Ctrl+Enter to send)"}
              className="mt-2 min-h-28 resize-none border-0 bg-background/60 px-3 text-body"
              maxLength={6000}
            />
            {rec.error && <p className="mt-2 text-xs text-danger">{rec.error}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {rec.supported ? (
                <button
                  type="button"
                  onPointerDown={onMicDown}
                  onPointerUp={onMicUp}
                  onPointerLeave={() => rec.listening && Date.now() - holdStart.current > 450 && rec.stop()}
                  onClick={onMicClick}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      if (rec.listening) rec.stop();
                      else rec.start();
                    }
                  }}
                  disabled={s.status !== "answering"}
                  aria-pressed={rec.listening}
                  aria-label={rec.listening ? "Stop recording" : "Hold or tap to speak your answer"}
                  className={cn(
                    "grid size-12 shrink-0 select-none place-items-center rounded-full text-primary-foreground transition disabled:opacity-40",
                    rec.listening ? "bg-danger shadow-[0_0_0_6px_color-mix(in_oklab,var(--danger)_25%,transparent)]" : "bg-primary",
                  )}
                >
                  {rec.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
                </button>
              ) : (
                <span className="text-xs text-muted-foreground">Voice input isn&apos;t supported in this browser. Typing works everywhere.</span>
              )}
              <Button onClick={() => submit()} disabled={s.status !== "answering"} className="flex-1 sm:flex-none">
                {s.status === "thinking" ? <Loader2 className="animate-spin" /> : <Send />} Send answer
              </Button>
              <Button variant="outline" onClick={() => submit(true)} disabled={s.status !== "answering"}>
                <CircleHelp /> I don&apos;t know
              </Button>
              <Button
                variant="ghost"
                onClick={() => current && say(`${current.reaction ? `${current.reaction} ` : ""}${current.question}`, current.speaker)}
                disabled={!current || s.status === "thinking"}
              >
                <Repeat2 /> Repeat
              </Button>
            </div>
          </div>
        )}

        {s.status === "done" && (
          <div className="mt-4 rounded-2xl border bg-card p-5 text-center">
            <p className="font-display text-title">That&apos;s the last question.</p>
            <p className="mt-1 text-muted-foreground">The panel is ready to give its verdict.</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" onClick={() => setShowTranscript((v) => !v)} aria-expanded={showTranscript} className="inline-flex h-11 items-center gap-1.5 text-small text-muted-foreground hover:text-foreground">
          <ChevronDown className={cn("size-4 transition", showTranscript && "rotate-180")} /> Transcript ({s.turns.filter((t) => t.answer !== null || t.skipped).length} answered)
        </button>
        <Button variant={s.status === "done" ? "accent" : "outline"} onClick={finish} disabled={finishing || (s.turns.filter((t) => t.answer || t.skipped).length === 0 && s.status !== "done")} size="lg">
          {finishing ? <Loader2 className="animate-spin" /> : <Flag />} End &amp; get verdict
        </Button>
      </div>

      {showTranscript && (
        <ol className="mt-3 space-y-3">
          {s.turns.map((t) => (
            <li key={t.idx} className="rounded-xl border bg-card/60 p-3 text-small">
              <p className="font-semibold">
                {byId(t.speaker)?.name}
                {t.addressed_to_name ? ` → ${t.addressed_to_name}` : ""}: <span className="font-normal">{t.question}</span>
              </p>
              <p className="mt-1.5 text-muted-foreground">{t.skipped ? "I don't know." : (t.answer ?? "…")}</p>
            </li>
          ))}
        </ol>
      )}

      {/* Pause overlay */}
      {s.status === "paused" && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/85 p-6 backdrop-blur" role="dialog" aria-modal="true" aria-label="Paused">
          <div className="max-w-sm text-center">
            <Pause className="mx-auto size-10 text-primary" aria-hidden />
            <p className="mt-4 font-display text-title">Paused</p>
            <p className="mt-2 text-muted-foreground">The panel will wait. Drink some water. Your timer is stopped.</p>
            <Button className="mt-6" size="lg" onClick={togglePause} autoFocus>
              <Play /> Resume
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Wand2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { PitchFeedback } from "@/lib/ai/prompts/pitchFeedback";
import { speechMetrics } from "@/lib/speech-metrics";
import { useRecognition } from "@/lib/voice/use-recognition";
import { cn } from "@/lib/utils";

/** Record yourself saying the pitch; get pace and filler-word stats instantly, and optional AI feedback. */
export function PitchPractice({ projectId, kind }: { projectId: string; kind: "pitch_30" | "pitch_2min" }) {
  const rec = useRecognition();
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);
  const [fb, setFb] = useState<PitchFeedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useRef<ReturnType<typeof setInterval> | null>(null);
  const goal = kind === "pitch_30" ? 30 : 120;

  useEffect(() => () => clearInterval(t.current ?? undefined), []);

  const start = () => {
    rec.reset();
    setFb(null);
    setDone(false);
    setSeconds(0);
    rec.start();
    t.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };
  const stop = () => {
    rec.stop();
    clearInterval(t.current ?? undefined);
    setDone(true);
  };
  const m = speechMetrics(rec.text, seconds);

  const getFeedback = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/coach/${projectId}/pitch-feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, transcript: rec.text, seconds: Math.max(1, seconds) }),
    });
    const j = (await res.json().catch(() => ({}))) as PitchFeedback & { error?: string };
    setBusy(false);
    if (!res.ok) return setError(j.error ?? "Couldn't get feedback.");
    setFb(j);
  };

  if (!rec.supported) {
    return <p className="text-xs text-muted-foreground">Pitch practice needs speech recognition (Chrome on Android or desktop). You can still read the pitch aloud with a timer.</p>;
  }

  return (
    <div className="rounded-xl border bg-background/60 p-3">
      <div className="flex flex-wrap items-center gap-3">
        {rec.listening ? (
          <Button variant="destructive" onClick={stop}>
            <Square /> Stop ({seconds}s)
          </Button>
        ) : (
          <Button variant="outline" onClick={start}>
            <Mic /> Practice saying it
          </Button>
        )}
        <span className="text-xs text-muted-foreground">Goal: about {goal} seconds</span>
      </div>
      {rec.error && <p className="mt-2 text-xs text-danger">{rec.error}</p>}
      {(rec.listening || done) && rec.text && (
        <p className="mt-3 max-h-32 overflow-y-auto rounded-lg bg-secondary/50 p-2 text-small text-muted-foreground" aria-live="polite">
          {rec.text}
        </p>
      )}
      {done && m.words > 0 && (
        <div className="mt-3 space-y-3">
          <dl className="grid grid-cols-3 gap-2 text-center text-small">
            <Stat label="Time" value={`${seconds}s`} warn={Math.abs(seconds - goal) > goal * 0.25} />
            <Stat label="Pace" value={`${m.wpm} wpm`} warn={m.pace !== "good"} hint={m.pace === "fast" ? "Too fast" : m.pace === "slow" ? "A bit slow" : "Good pace"} />
            <Stat label="Fillers" value={String(m.fillers)} warn={m.fillers > 3} hint={Object.keys(m.fillerCounts).slice(0, 3).join(", ")} />
          </dl>
          {!fb && (
            <Button size="sm" onClick={getFeedback} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Wand2 />} Get coach feedback
            </Button>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {fb && (
            <div className="grid gap-3 text-small sm:grid-cols-2">
              <div>
                <p className="font-semibold text-success">Went well</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">{fb.went_well.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <p className="font-semibold text-warning">Next attempt</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">{[...fb.improve, ...fb.missed_points.map((p) => `Mention: ${p}`)].map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, warn, hint }: { label: string; value: string; warn?: boolean; hint?: string }) {
  return (
    <div className={cn("rounded-lg p-2", warn ? "bg-warning/15" : "bg-success/10")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="text-[0.7rem] text-muted-foreground">{hint}</dd>}
    </div>
  );
}

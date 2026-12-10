"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { DEMO_TRANSCRIPT_KEY } from "@/components/defense/guest-room";
import type { UITurn } from "@/components/defense/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";
import { DeliberatingScreen, useRotatingLine } from "./deliberating";
import { VerdictView, type VerdictData } from "./verdict-view";

type V = VerdictData & { turns: { idx: number; score: number; feedback: string; improved_answer: string }[] };

export function DemoVerdict() {
  const [turns, setTurns] = useState<UITurn[] | null>(null);
  const [verdict, setVerdict] = useState<V | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);
  const line = useRotatingLine();

  const run = async (t: UITurn[]) => {
    setError(null);
    const res = await fetch("/api/demo/verdict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ turns: t }) });
    const j = (await res.json().catch(() => ({}))) as V & { error?: string };
    if (!res.ok) return setError(j.error ?? "The panel couldn't finish the verdict.");
    setVerdict(j);
    sessionStorage.removeItem(DEMO_TRANSCRIPT_KEY);
  };

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const raw = sessionStorage.getItem(DEMO_TRANSCRIPT_KEY);
    const t = raw ? (JSON.parse(raw) as UITurn[]) : [];
    setTurns(t);
    if (t.length) void run(t);
  }, []);

  if (turns && !turns.length && !verdict) {
    return (
      <div className="py-16 text-center">
        <p className="text-title font-semibold">No demo defense to grade</p>
        <Button asChild className="mt-5">
          <Link href="/demo">Back to the demo</Link>
        </Button>
      </div>
    );
  }
  if (!verdict) return <DeliberatingScreen line={line} error={error} onRetry={() => turns && run(turns)} />;

  const byIdx = new Map(verdict.turns.map((t) => [t.idx, t]));
  return (
    <>
      <Badge variant="accent" className="mb-4">
        DEMO · nothing was saved
      </Badge>
      <VerdictView
        verdict={verdict}
        shareUrl={`/api/og/score?s=${verdict.score}&g=${verdict.grade}`}
        turns={(turns ?? []).map((t) => ({
          idx: t.idx,
          speaker: DEFAULT_PANEL.find((p) => p.id === t.speaker)?.name ?? t.speaker,
          question: t.question,
          answer: t.answer,
          skipped: t.skipped,
          score: byIdx.get(t.idx)?.score ?? null,
          feedback: byIdx.get(t.idx)?.feedback ?? null,
          improved_answer: byIdx.get(t.idx)?.improved_answer ?? null,
        }))}
        footer={
          <div className="rounded-2xl border bg-card p-5 text-center">
            <p className="font-display text-title font-semibold">Now do it with your own project.</p>
            <p className="mt-1 text-muted-foreground">Upload your chapters and the panel will question you on your own work.</p>
            <Button asChild size="lg" className="mt-4">
              <Link href="/login">
                <LogIn /> Continue with Google
              </Link>
            </Button>
          </div>
        }
      />
    </>
  );
}

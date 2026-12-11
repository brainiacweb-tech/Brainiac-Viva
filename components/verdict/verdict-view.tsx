"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { animate } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Crosshair, LineChart, Share2, Skull, Sparkles, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import type { CriteriaScores } from "@/lib/rubric";
import { useReducedMotionSafe } from "@/lib/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { Confetti } from "./confetti";
import { CriteriaRadar } from "./criteria-radar";

export interface VerdictData {
  score: number;
  grade: string;
  summary: string;
  criteria: CriteriaScores;
  strengths: string[];
  weaknesses: string[];
  killer_questions: { question: string; why: string; better_answer: string }[];
}
export interface BreakdownTurn {
  idx: number;
  speaker: string;
  question: string;
  answer: string | null;
  skipped: boolean;
  score: number | null;
  feedback: string | null;
  improved_answer: string | null;
}

interface Props {
  verdict: VerdictData;
  turns: BreakdownTurn[];
  retryHref?: string;
  shareUrl?: string;
  footer?: React.ReactNode;
}

function useCountUp(target: number) {
  const reduce = useReducedMotionSafe();
  const [n, setN] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) return setN(target);
    const c = animate(0, target, { duration: 1.6, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [target, reduce]);
  return n;
}

export function VerdictView({ verdict, turns, retryHref, shareUrl, footer }: Props) {
  const shown = useCountUp(verdict.score);
  const [open, setOpen] = useState<number | null>(null);
  const tone = verdict.score >= 70 ? "text-success" : verdict.score >= 50 ? "text-accent" : "text-danger";

  const share = async () => {
    if (!shareUrl) return;
    const text = `I scored ${verdict.score} on Brainiac Viva. Rehearse your defense before the panel does.`;
    try {
      const blob = await fetch(shareUrl).then((r) => r.blob());
      const file = new File([blob], "brainiac-viva-score.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="space-y-5">
      <Confetti fire={verdict.score >= 80} />
      <Card className="overflow-hidden">
        <CardContent className="hall-bg flex flex-col items-center gap-2 pb-8 pt-8 text-center">
          <p className="text-small font-medium uppercase tracking-widest text-muted-foreground">The panel&apos;s verdict</p>
          <p className={cn("font-display text-[4.5rem] font-semibold leading-none tabular-nums sm:text-[5.5rem]", tone)} aria-label={`Score ${verdict.score} out of 100`}>
            {shown}
            <span className="text-[1.5rem] text-muted-foreground">/100</span>
          </p>
          <p className="rounded-full bg-primary px-4 py-1 font-display text-title font-semibold text-primary-foreground" aria-label={`Grade ${verdict.grade}`}>
            Grade {verdict.grade}
          </p>
          <p className="mt-3 max-w-xl text-body">&ldquo;{verdict.summary}&rdquo;</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {retryHref && (
              <Button asChild>
                <Link href={retryHref}>
                  <Crosshair /> Retry weak spots
                </Link>
              </Button>
            )}
            {shareUrl && (
              <Button variant="outline" onClick={share}>
                <Share2 /> Share score
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">A practice score from AI examiners. It does not predict or guarantee your real grade.</p>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section>
          <SectionHeader>
            <SectionTitle>How you did, by criterion</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <CriteriaRadar criteria={verdict.criteria} />
          </SectionContent>
        </Section>
        <div className="space-y-5">
          <ListCard title="Strengths" icon={Check} tone="text-success" items={verdict.strengths} />
          <ListCard title="Weaknesses" icon={TriangleAlert} tone="text-warning" items={verdict.weaknesses} />
        </div>
      </div>

      <Section>
        <SectionHeader>
          <SectionTitle className="flex items-center gap-2">
            <Skull className="size-5 text-danger" aria-hidden /> 3 questions that would sink you
          </SectionTitle>
        </SectionHeader>
        <SectionContent className="space-y-4">
          {verdict.killer_questions.map((k, i) => (
            <div key={i} className="rounded-xl border bg-background/60 p-4">
              <p className="font-semibold">{k.question}</p>
              <p className="mt-1 text-small text-muted-foreground">{k.why}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-success">
                <Sparkles className="size-3.5" aria-hidden /> A stronger answer
              </p>
              <p className="mt-1 text-small">{k.better_answer}</p>
            </div>
          ))}
        </SectionContent>
      </Section>

      {turns.length > 0 && (
        <Section>
          <SectionHeader>
            <SectionTitle>Answer by answer</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <ol className="space-y-2">
              {turns.map((t) => {
                const isOpen = open === t.idx;
                return (
                  <li key={t.idx} className="rounded-xl border">
                    <button type="button" onClick={() => setOpen(isOpen ? null : t.idx)} aria-expanded={isOpen} className="flex min-h-14 w-full items-center gap-3 p-3 text-left">
                      <ScorePill score={t.score} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-muted-foreground">{t.speaker}</span>
                        <span className={cn("block text-small", !isOpen && "line-clamp-2")}>{t.question}</span>
                      </span>
                      <ChevronDown className={cn("size-4 shrink-0 transition", isOpen && "rotate-180")} aria-hidden />
                    </button>
                    {isOpen && (
                      <div className="space-y-3 border-t p-3 text-small">
                        <Block label="Your answer">{t.skipped ? "I don't know." : t.answer}</Block>
                        {t.feedback && <Block label="Panel feedback">{t.feedback}</Block>}
                        {t.improved_answer && (
                          <Block label="Improved answer" className="rounded-lg bg-success/10 p-3">
                            {t.improved_answer}
                          </Block>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </SectionContent>
        </Section>
      )}

      {footer ?? (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/progress">
              <LineChart /> See my progress
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/defend">
              New mock defense <ArrowRight />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function ScorePill({ score }: { score: number | null }) {
  if (score === null) return <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs">–</span>;
  const c = score >= 7 ? "bg-success/15 text-success" : score >= 5 ? "bg-accent/20 text-foreground" : "bg-danger/15 text-danger";
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-small font-semibold tabular-nums", c)} aria-label={`${score} out of 10`}>
      {score}
    </span>
  );
}

function Block({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 whitespace-pre-wrap">{children}</p>
    </div>
  );
}

function ListCard({ title, icon: Icon, tone, items }: { title: string; icon: typeof Check; tone: string; items: string[] }) {
  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="text-body">{title}</SectionTitle>
      </SectionHeader>
      <SectionContent>
        <ul className="space-y-2 text-small">
          {items.map((s, i) => (
            <li key={i} className="flex gap-2">
              <Icon className={cn("mt-0.5 size-4 shrink-0", tone)} aria-hidden />
              {s}
            </li>
          ))}
        </ul>
      </SectionContent>
    </Section>
  );
}

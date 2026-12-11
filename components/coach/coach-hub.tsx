"use client";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { BookA, CheckCircle2, ChevronDown, Circle, Clock, Gavel, ListChecks, MessagesSquare, Mic2, Presentation, ScanEye, TriangleAlert } from "lucide-react";
import { setFixDone } from "@/app/(app)/coach/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section, SectionContent } from "@/components/ui/section";
import type { FixList, Glossary, Pitch, QuestionBank, SlidePlan } from "@/lib/ai/prompts/coach";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import type { SlideReview } from "@/lib/ai/prompts/slideReview";
import { cn } from "@/lib/utils";
import { PitchPractice } from "./pitch-practice";
import { SectionShell } from "./section-shell";
import { useGenerate } from "./use-generate";

type Out<T> = { content: T; created_at: string } | null;
interface Props {
  projectId: string;
  hasSlides: boolean;
  pitch: Out<Pitch>;
  slides: Out<SlidePlan & { time_limit_minutes?: number }>;
  questions: Out<QuestionBank>;
  fixes: Out<FixList & { items: (FixList["items"][number] & { key: string })[] }>;
  slideReview: Out<SlideReview>;
  glossary: Out<Glossary>;
  fixDone: string[];
}

const TABS = [
  { id: "pitch", label: "Pitch", icon: Mic2 },
  { id: "slides", label: "Slide plan", icon: Presentation },
  { id: "questions", label: "Questions", icon: MessagesSquare },
  { id: "fixes", label: "Fix list", icon: ListChecks },
  { id: "slide_review", label: "Slide review", icon: ScanEye },
  { id: "glossary", label: "Glossary", icon: BookA },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function CoachHub(props: Props) {
  const [tab, setTab] = useState<Tab>("pitch");
  const g = useGenerate(props.projectId);
  const shell = (id: string) => ({ busy: g.busy === id, error: g.busy === null ? g.error : null, onGenerate: () => g.generate(id) });

  return (
    <div className="space-y-5">
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Coaching sections" className="inline-flex gap-1 rounded-xl border bg-card p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn("inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-small transition", tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              <t.icon className="size-4" aria-hidden />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "pitch" && (
          <SectionShell title="Your pitch" description="A 30-second and a 2-minute version, built from your own documents." hasContent={!!props.pitch} updatedAt={props.pitch?.created_at} {...shell("pitch")}>
            {props.pitch && <PitchSection projectId={props.projectId} p={props.pitch.content} />}
          </SectionShell>
        )}
        {tab === "slides" && (
          <SectionShell
            title="Slide-by-slide plan"
            description={`What goes on each slide, what to say, and timing${props.slides?.content.time_limit_minutes ? ` for a ${props.slides.content.time_limit_minutes}-minute slot` : ""}.`}
            hasContent={!!props.slides}
            updatedAt={props.slides?.created_at}
            {...shell("slides")}
          >
            {props.slides && <SlidesSection s={props.slides.content} />}
          </SectionShell>
        )}
        {tab === "questions" && (
          <SectionShell title="Likely questions" description="What a panel will probably ask, why, and a model answer grounded only in your work." hasContent={!!props.questions} updatedAt={props.questions?.created_at} {...shell("questions")}>
            {props.questions && <QuestionsSection q={props.questions.content} />}
          </SectionShell>
        )}
        {tab === "fixes" && (
          <SectionShell title="Fix before defense" description="Your weak spots, prioritised and linked to chapters. Tick them off as you fix them." hasContent={!!props.fixes} updatedAt={props.fixes?.created_at} {...shell("fixes")}>
            {props.fixes && <FixesSection projectId={props.projectId} items={props.fixes.content.items} done={props.fixDone} />}
          </SectionShell>
        )}
        {tab === "slide_review" && (
          <SectionShell
            title="Slide review"
            description="Per-slide feedback on text load, evidence and clarity."
            hasContent={!!props.slideReview}
            updatedAt={props.slideReview?.created_at}
            generateLabel="Review my slides"
            disabledReason={props.hasSlides ? null : "Upload your slides (PPTX or PDF) on the Project page to unlock the slide review."}
            {...shell("slide_review")}
          >
            {props.slideReview && <SlideReviewSection r={props.slideReview.content} />}
          </SectionShell>
        )}
        {tab === "glossary" && (
          <SectionShell title="Glossary drill" description="Terms the panel could ask you to define. Say each one aloud before you flip it." hasContent={!!props.glossary} updatedAt={props.glossary?.created_at} {...shell("glossary")}>
            {props.glossary && <GlossarySection terms={props.glossary.content.terms} />}
          </SectionShell>
        )}
      </div>
    </div>
  );
}

function PitchSection({ projectId, p }: { projectId: string; p: Pitch }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {(
        [
          ["pitch_30", "30-second pitch", p.pitch_30],
          ["pitch_2min", "2-minute pitch", p.pitch_2min],
        ] as const
      ).map(([k, label, text]) => (
        <Section key={k}>
          <SectionContent className="space-y-3 pt-5 sm:pt-6">
            <p className="flex items-center gap-1.5 text-small font-semibold">
              <Clock className="size-4 text-primary" aria-hidden /> {label}
            </p>
            <p className="whitespace-pre-line leading-relaxed">{text}</p>
            <PitchPractice projectId={projectId} kind={k} />
          </SectionContent>
        </Section>
      ))}
      <Section className="lg:col-span-2">
        <SectionContent className="space-y-1 p-5 sm:p-5">
          <p className="text-small font-semibold">Points you must land</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {p.key_points.map((k, i) => (
              <li key={i} className="rounded-full bg-secondary px-3 py-1.5 text-small">
                {k}
              </li>
            ))}
          </ul>
        </SectionContent>
      </Section>
    </div>
  );
}

function SlidesSection({ s }: { s: SlidePlan }) {
  const total = s.slides.reduce((n, x) => n + x.seconds, 0);
  let elapsed = 0;
  return (
    <div className="space-y-3">
      <p className="text-small text-muted-foreground">
        {s.slides.length} slides · about {Math.round(total / 60)} min {total % 60 ? `${total % 60}s` : ""}
      </p>
      <ol className="space-y-3">
        {s.slides.map((sl, i) => {
          const at = elapsed;
          elapsed += sl.seconds;
          return (
            <li key={i}>
              <Section>
                <SectionContent className="grid gap-4 pt-5 sm:pt-6 md:grid-cols-[220px_1fr]">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Slide {i + 1} · {Math.floor(at / 60)}:{String(at % 60).padStart(2, "0")} · {sl.seconds}s
                    </p>
                    <p className="mt-1 font-semibold">{sl.title}</p>
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-small text-muted-foreground">
                      {sl.on_slide.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg bg-secondary/50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Say</p>
                    <p className="mt-1 text-small leading-relaxed">{sl.say}</p>
                  </div>
                </SectionContent>
              </Section>
            </li>
          );
        })}
      </ol>
      {s.tips.length > 0 && (
        <ul className="space-y-1 text-small text-muted-foreground">
          {s.tips.map((t, i) => (
            <li key={i}>Tip: {t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionsSection({ q }: { q: QuestionBank }) {
  const [open, setOpen] = useState<number | null>(null);
  const groups = useMemo(() => QUESTION_AREAS.map((a) => ({ area: a, items: q.questions.map((x, i) => ({ ...x, i })).filter((x) => x.area === a) })).filter((g) => g.items.length), [q]);
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.area}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-semibold">
              {g.area} <span className="text-small font-normal text-muted-foreground">({g.items.length})</span>
            </h3>
            <Button asChild size="sm" variant="ghost">
              <Link href={`/defend?focus=${encodeURIComponent(g.area)}`}>
                <Gavel /> Drill this area
              </Link>
            </Button>
          </div>
          <ul className="space-y-2">
            {g.items.map((x) => {
              const isOpen = open === x.i;
              return (
                <li key={x.i} className="rounded-xl border bg-card">
                  <button type="button" onClick={() => setOpen(isOpen ? null : x.i)} aria-expanded={isOpen} className="flex min-h-14 w-full items-center gap-3 p-3 text-left">
                    <span className="flex-1 text-small font-medium">{x.question}</span>
                    {x.missing && (
                      <Badge variant="outline" className="shrink-0 border-warning/50 text-warning">
                        Gap
                      </Badge>
                    )}
                    <ChevronDown className={cn("size-4 shrink-0 transition", isOpen && "rotate-180")} aria-hidden />
                  </button>
                  {isOpen && (
                    <div className="space-y-3 border-t p-3 text-small">
                      <p className="text-muted-foreground">
                        <span className="font-semibold text-foreground">Why they ask: </span>
                        {x.why}
                      </p>
                      <div className="rounded-lg bg-success/10 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-success">Model answer</p>
                        <p className="mt-1 leading-relaxed">{x.model_answer}</p>
                        <p className="mt-2 text-xs text-muted-foreground">Source: {x.source}</p>
                      </div>
                      {x.missing && x.to_add && (
                        <p className="flex gap-2 rounded-lg bg-warning/10 p-3">
                          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                          <span>
                            <span className="font-semibold">Your documents don&apos;t cover this. </span>
                            {x.to_add}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function FixesSection({ projectId, items, done }: { projectId: string; items: (FixList["items"][number] & { key: string })[]; done: string[] }) {
  const [, start] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(new Set(done), (s: Set<string>, a: { key: string; v: boolean }) => {
    const n = new Set(s);
    if (a.v) n.add(a.key);
    else n.delete(a.key);
    return n;
  });
  const count = items.filter((i) => optimistic.has(i.key)).length;
  const toggle = (key: string, v: boolean) =>
    start(async () => {
      setOptimistic({ key, v });
      await setFixDone(projectId, key, v);
    });
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${(count / Math.max(1, items.length)) * 100}%` }} />
        </div>
        <span className="text-small tabular-nums text-muted-foreground">
          {count}/{items.length} done
        </span>
      </div>
      <ul className="space-y-2">
        {items.map((it) => {
          const on = optimistic.has(it.key);
          return (
            <li key={it.key}>
              <label className={cn("flex cursor-pointer gap-3 rounded-xl border bg-card p-3.5 transition", on && "opacity-60")}>
                <input type="checkbox" className="sr-only" checked={on} onChange={(e) => toggle(it.key, e.target.checked)} />
                {on ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden /> : <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className={cn("block font-medium", on && "line-through")}>{it.issue}</span>
                  <span className="mt-0.5 block text-small text-muted-foreground">{it.action}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant="outline">{it.chapter}</Badge>
                    <Badge variant={it.priority === "high" ? "accent" : "outline"}>{it.priority} priority</Badge>
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SlideReviewSection({ r }: { r: SlideReview }) {
  const toFix = r.slides.filter((s) => s.status === "fix").length;
  return (
    <div className="space-y-3">
      <Section>
        <SectionContent className="space-y-1 p-5 sm:p-5">
          <p>{r.overall}</p>
          <p className="mt-2 text-small text-muted-foreground">
            {toFix} of {r.slides.length} slides need work.
          </p>
        </SectionContent>
      </Section>
      <ul className="grid gap-3 md:grid-cols-2">
        {r.slides.map((s) => (
          <li key={s.number} className="rounded-xl border bg-card p-3.5">
            <p className="flex items-center gap-2">
              {s.status === "good" ? <CheckCircle2 className="size-4 text-success" aria-label="Good" /> : <TriangleAlert className="size-4 text-warning" aria-label="Needs work" />}
              <span className="text-xs text-muted-foreground">Slide {s.number}</span>
              <span className="truncate font-medium">{s.title}</span>
            </p>
            {s.issues.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-small text-muted-foreground">
                {s.issues.map((i, k) => (
                  <li key={k}>{i}</li>
                ))}
              </ul>
            )}
            {s.suggestion && <p className="mt-2 text-small">{s.suggestion}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function GlossarySection({ terms }: { terms: Glossary["terms"] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const t = terms[i]!;
  const next = (knewIt: boolean) => {
    const k = new Set(known);
    if (knewIt) k.add(i);
    else k.delete(i);
    setKnown(k);
    setFlipped(false);
    setI((i + 1) % terms.length);
  };
  if (showAll) {
    return (
      <div className="space-y-3">
        <Button variant="outline" size="sm" onClick={() => setShowAll(false)}>
          Back to drill
        </Button>
        <dl className="grid gap-3 md:grid-cols-2">
          {terms.map((x, k) => (
            <div key={k} className="rounded-xl border bg-card p-3.5">
              <dt className="font-semibold">{x.term}</dt>
              <dd className="mt-1 text-small">{x.definition}</dd>
              <dd className="mt-1 text-xs text-muted-foreground">In your project: {x.in_project}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <p className="text-center text-small text-muted-foreground">
        Card {i + 1} of {terms.length} · {known.size} known
      </p>
      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        aria-label={flipped ? "Hide definition" : "Show definition"}
        className="flex min-h-56 w-full flex-col items-center justify-center rounded-2xl border bg-card p-6 text-center shadow-sm transition hover:border-primary/50"
      >
        <p className="font-display text-[1.6rem] font-semibold">{t.term}</p>
        {flipped ? (
          <div className="mt-4 space-y-2" aria-live="polite">
            <p>{t.definition}</p>
            <p className="text-small text-muted-foreground">In your project: {t.in_project}</p>
          </div>
        ) : (
          <p className="mt-4 text-small text-muted-foreground">Define it aloud, then tap to check.</p>
        )}
      </button>
      <div className="flex justify-center gap-2">
        <Button variant="outline" onClick={() => next(false)}>
          Practise again
        </Button>
        <Button onClick={() => next(true)}>I knew it</Button>
      </div>
      <div className="text-center">
        <Button variant="link" size="sm" onClick={() => setShowAll(true)}>
          See all terms
        </Button>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Gavel, Loader2, RefreshCw, Save, Sparkles } from "lucide-react";
import { saveFinalGrade, saveLiveNotes } from "@/app/(app)/lecturer/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { DraftGrade, LiveQuestions } from "@/lib/ai/prompts/liveGrading";
import { weightedTotal, type RubricCriterion } from "@/lib/rubric";

interface Props {
  gradingId: string;
  rubric: RubricCriterion[];
  summary: string[];
  weaknesses: string[];
  initialNotes: Record<string, string>;
  initialDraft: unknown;
  finalSaved: boolean;
}

export function LiveGrading({ gradingId, rubric, summary, weaknesses, initialNotes, initialDraft, finalSaved }: Props) {
  const [notes, setNotes] = useState<Record<string, string>>(initialNotes);
  const [qs, setQs] = useState<LiveQuestions["questions"] | null>(null);
  const [asked, setAsked] = useState<Set<number>>(new Set());
  const [draft, setDraft] = useState<(DraftGrade & { total: number }) | null>(initialDraft as never);
  const [busy, setBusy] = useState<"questions" | "draft" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(finalSaved);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Autosave notes while the lecturer types.
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveLiveNotes(gradingId, notes), 1200);
    return () => clearTimeout(timer.current ?? undefined);
  }, [notes, gradingId]);

  const call = async (action: "questions" | "draft") => {
    setBusy(action);
    setError(null);
    const res = await fetch(`/api/live/${gradingId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action === "questions" ? { action } : { action, notes: Object.fromEntries(Object.entries(notes).filter(([k]) => k !== "_general")), general: notes._general ?? "" }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setError((j as { error?: string }).error ?? "Something went wrong.");
    if (action === "questions") setQs((j as LiveQuestions).questions);
    else setDraft(j as DraftGrade & { total: number });
  };

  const total = draft ? weightedTotal(rubric, Object.fromEntries(draft.criteria.map((c) => [c.key, c.score]))) : null;

  return (
    <div className="space-y-5">
      <Alert tone="info">AI suggestions and drafts are assistance only. You, the examiner, make the final decision on every score.</Alert>
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Section>
            <SectionHeader>
              <SectionTitle className="text-body">Notes per criterion</SectionTitle>
              <SectionDescription>Type quick notes as the student answers. They save automatically.</SectionDescription>
            </SectionHeader>
            <SectionContent className="space-y-4">
              {rubric.map((c) => (
                <div key={c.key} className="space-y-1.5">
                  <label htmlFor={`n-${c.key}`} className="flex justify-between text-small font-medium">
                    {c.label} <span className="text-muted-foreground">{c.weight}%</span>
                  </label>
                  <Textarea id={`n-${c.key}`} value={notes[c.key] ?? ""} onChange={(e) => setNotes({ ...notes, [c.key]: e.target.value })} className="min-h-16" />
                </div>
              ))}
              <div className="space-y-1.5">
                <label htmlFor="n-general" className="text-small font-medium">
                  General notes
                </label>
                <Textarea id="n-general" value={notes._general ?? ""} onChange={(e) => setNotes({ ...notes, _general: e.target.value })} className="min-h-20" />
              </div>
              <Button onClick={() => call("draft")} disabled={busy !== null}>
                {busy === "draft" ? <Loader2 className="animate-spin" /> : <Gavel />} {draft ? "Redraft grade from notes" : "Draft grade from my notes"}
              </Button>
            </SectionContent>
          </Section>

          {draft && (
            <Section>
              <SectionHeader>
                <SectionTitle className="text-body">Draft grade · edit before saving</SectionTitle>
                <SectionDescription>Weighted total: {total}/100</SectionDescription>
              </SectionHeader>
              <SectionContent className="space-y-4">
                {draft.criteria.map((c, i) => {
                  const r = rubric.find((x) => x.key === c.key);
                  return (
                    <div key={c.key} className="grid gap-2 sm:grid-cols-[1fr_90px]">
                      <div>
                        <p className="text-small font-medium">{r?.label ?? c.key}</p>
                        <Input aria-label={`Comment for ${r?.label}`} value={c.comment} onChange={(e) => setDraft({ ...draft, criteria: draft.criteria.map((x, k) => (k === i ? { ...x, comment: e.target.value } : x)) })} />
                      </div>
                      <Input aria-label={`Score for ${r?.label}`} type="number" min={0} max={100} value={c.score} onChange={(e) => setDraft({ ...draft, criteria: draft.criteria.map((x, k) => (k === i ? { ...x, score: Math.max(0, Math.min(100, Number(e.target.value))) } : x)) })} className="self-end" />
                    </div>
                  );
                })}
                <div className="space-y-1.5">
                  <label htmlFor="fb" className="text-small font-medium">
                    Written feedback to the student
                  </label>
                  <Textarea id="fb" value={draft.feedback} onChange={(e) => setDraft({ ...draft, feedback: e.target.value })} className="min-h-32" />
                </div>
                <Button
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await saveFinalGrade(gradingId, { criteria: draft.criteria, feedback: draft.feedback, total: total ?? 0 });
                      if (!r.ok) return setError(r.error);
                      setSaved(true);
                    })
                  }
                >
                  {pending ? <Loader2 className="animate-spin" /> : saved ? <Check /> : <Save />} {saved ? "Final grade saved" : "Save as my final grade"}
                </Button>
              </SectionContent>
            </Section>
          )}
          {error && <Alert tone="error">{error}</Alert>}
        </div>

        <aside className="space-y-5">
          <Section>
            <SectionHeader>
              <SectionTitle className="text-body">The project in brief</SectionTitle>
            </SectionHeader>
            <SectionContent className="space-y-3 text-small">
              <ul className="list-disc space-y-1 pl-5">{summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
              {weaknesses.length > 0 && (
                <>
                  <p className="font-semibold">Possible weak spots</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">{weaknesses.slice(0, 5).map((s, i) => <li key={i}>{s}</li>)}</ul>
                </>
              )}
            </SectionContent>
          </Section>
          <Section>
            <SectionHeader>
              <SectionTitle className="flex items-center justify-between text-body">
                Suggested questions
                <Button size="sm" variant="ghost" onClick={() => call("questions")} disabled={busy !== null}>
                  {busy === "questions" ? <Loader2 className="animate-spin" /> : qs ? <RefreshCw /> : <Sparkles />} {qs ? "New set" : "Suggest"}
                </Button>
              </SectionTitle>
            </SectionHeader>
            <SectionContent>
              {!qs ? (
                <p className="text-small text-muted-foreground">Get questions tailored to this project&apos;s weakest points.</p>
              ) : (
                <ol className="space-y-2">
                  {qs.map((q, i) => (
                    <li key={i}>
                      <label className="flex cursor-pointer gap-2 rounded-lg border p-2.5 text-small">
                        <input type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" checked={asked.has(i)} onChange={() => setAsked((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })} aria-label="Mark as asked" />
                        <span className={asked.has(i) ? "text-muted-foreground line-through" : ""}>
                          <span className="block">{q.question}</span>
                          <span className="block text-xs text-muted-foreground">Listen for: {q.listen_for}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ol>
              )}
            </SectionContent>
          </Section>
        </aside>
      </div>
    </div>
  );
}

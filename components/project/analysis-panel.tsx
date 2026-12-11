"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BrainCircuit, CircleHelp, FlaskConical, ListChecks, Loader2, RefreshCw, Sparkles, Target } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import type { Analysis } from "@/lib/ai/prompts/analysis";

const DISCIPLINE_LABEL: Record<Analysis["discipline"], string> = {
  system_build: "System build",
  quantitative: "Quantitative study",
  qualitative: "Qualitative study",
  mixed_methods: "Mixed methods",
  engineering: "Engineering",
  health: "Health study",
  business: "Business study",
  other: "Research project",
};

const WAITING = [
  "Reading your chapters like an external examiner…",
  "Finding your research problem and objectives…",
  "Checking your methodology the way Dr. Mensah would…",
  "Spotting the weak points before the panel does…",
];

export function AnalysisPanel({
  projectId,
  analysis,
  status,
  hasDocs,
  autoStart = false,
}: {
  projectId: string;
  analysis: Analysis | null;
  status: string;
  hasDocs: boolean;
  /** Start the analysis on arrival (the upload-first setup sends students here with ?analyse=1). */
  autoStart?: boolean;
}) {
  const router = useRouter();
  const [running, setRunning] = useState(status === "analysing");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setTick((n) => n + 1), 3500);
    return () => clearInterval(t);
  }, [running]);

  async function run() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/analyze`, { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setError(body.error ?? "Analysis failed. Please try again.");
      router.refresh();
    } catch {
      setError("You seem to be offline. Reconnect and try again.");
    } finally {
      setRunning(false);
    }
  }

  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoStart || autoStarted.current) return;
    autoStarted.current = true;
    // Drop ?analyse=1 so a refresh or a shared link doesn't start another run.
    window.history.replaceState(null, "", window.location.pathname);
    if (hasDocs && !analysis && status !== "analysing") void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  if (running) {
    return (
      <Section>
        <SectionHeader>
          <SectionTitle className="flex items-center gap-2">
            <Loader2 className="size-5 animate-spin text-primary" aria-hidden /> Analysing your project
          </SectionTitle>
          <p className="text-small text-muted-foreground" aria-live="polite">
            {WAITING[tick % WAITING.length]} This takes about a minute.
          </p>
        </SectionHeader>
        <SectionContent className="space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-24 w-full" />
        </SectionContent>
      </Section>
    );
  }

  if (!analysis) {
    return (
      <Section>
        <SectionHeader>
          <SectionTitle className="flex items-center gap-2">
            <BrainCircuit className="size-5 text-primary" aria-hidden /> Project Analysis
          </SectionTitle>
          <p className="text-small text-muted-foreground">
            {hasDocs
              ? "Your documents are in. Run the analysis to unlock coaching and the mock defense."
              : "Upload your Chapter 1 to 3 (or the full report) to unlock the analysis."}
          </p>
        </SectionHeader>
        <SectionContent className="space-y-3">
          {error && <Alert tone="error">{error}</Alert>}
          <Button onClick={run} disabled={!hasDocs}>
            <Sparkles /> Analyse my project
          </Button>
        </SectionContent>
      </Section>
    );
  }

  const stale = status === "draft";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-title font-semibold">Project Analysis</h2>
          <Badge variant="accent">{DISCIPLINE_LABEL[analysis.discipline]}</Badge>
        </div>
        <Button variant="outline" size="sm" onClick={run}>
          <RefreshCw /> Re-run
        </Button>
      </div>
      {stale && <Alert>You uploaded new material since this analysis. Re-run it so coaching and the panel use everything.</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <Section>
        <SectionContent>
          <ul className="space-y-1.5">
            {analysis.summary.map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </SectionContent>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Topic icon={CircleHelp} title="Research problem">
          <p>{analysis.research_problem}</p>
        </Topic>
        <Topic icon={Target} title="Objectives">
          <ol className="list-decimal space-y-1 pl-5">
            {analysis.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ol>
        </Topic>
        <Topic icon={FlaskConical} title="Methodology">
          <p>{analysis.methodology}</p>
        </Topic>
        <Topic icon={ListChecks} title={analysis.discipline === "system_build" ? "Key system features" : "Key findings"}>
          <ul className="list-disc space-y-1 pl-5">
            {analysis.key_findings.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </Topic>
      </div>

      <Topic icon={AlertTriangle} title="Weak spots the panel will find">
        <ul className="space-y-3">
          {analysis.weaknesses.map((w, i) => (
            <li key={i} className="rounded-lg border bg-background/50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={w.severity === "high" ? "default" : "outline"}>{w.severity}</Badge>
                <span className="text-xs text-muted-foreground">{w.chapter}</span>
              </div>
              <p className="mt-1.5 font-medium text-foreground">{w.issue}</p>
              <p className="mt-1 text-small">{w.suggestion}</p>
            </li>
          ))}
          {analysis.missing.map((m, i) => (
            <li key={`m${i}`} className="rounded-lg border border-dashed p-3 text-small">
              <span className="font-medium text-foreground">Missing: </span>
              {m}
            </li>
          ))}
        </ul>
      </Topic>
    </div>
  );
}

function Topic({ icon: Icon, title, children }: { icon: typeof Target; title: string; children: React.ReactNode }) {
  return (
    <Section>
      <SectionHeader className="pb-3">
        <SectionTitle className="flex items-center gap-2 text-body">
          <Icon className="size-[18px] text-primary" aria-hidden /> {title}
        </SectionTitle>
      </SectionHeader>
      <SectionContent className="text-muted-foreground">{children}</SectionContent>
    </Section>
  );
}

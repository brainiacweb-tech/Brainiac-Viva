import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Crosshair, FileUp, LineChart } from "lucide-react";
import { ReadinessMeter } from "@/components/progress/readiness-meter";
import { ScoreCharts } from "@/components/progress/score-charts";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { requireProfile } from "@/lib/auth";
import { loadProgress } from "@/lib/data/progress";
import { getCurrentProject } from "@/lib/data/projects";
import { LENGTH_TURNS, STRICTNESS_LABEL } from "@/lib/panel/config";
import { focusAreasFor } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const { userId } = await requireProfile();
  const supabase = await createClient();
  const { current } = await getCurrentProject(supabase, userId);
  if (!current) {
    return (
      <>
        <PageHeader icon={LineChart} title="Progress" />
        <EmptyState icon={FileUp} title="No project yet" body="Set up your project, then every mock defense adds a point here." action={{ href: "/project", label: "Set up project" }} />
      </>
    );
  }
  const p = await loadProgress(supabase, userId, current.id);
  if (!p.history.length) {
    return (
      <>
        <PageHeader icon={LineChart} title="Progress" description={current.title} />
        <EmptyState
          icon={LineChart}
          title="No sessions yet"
          body="Your first mock defense will draw the first point on this chart. Even a Quick 5-question session counts."
          action={{ href: "/defend", label: "Start a mock defense" }}
        />
      </>
    );
  }
  const retry = p.lastVerdict?.criteria ? `/defend?focus=${encodeURIComponent(focusAreasFor(p.lastVerdict.criteria).join(","))}` : "/defend";

  return (
    <>
      <PageHeader icon={LineChart} title="Progress" description={current.title} />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Section>
          <SectionHeader>
            <SectionTitle>Scores over time</SectionTitle>
            <SectionDescription>{p.points.length ? `${p.points.length} graded session${p.points.length === 1 ? "" : "s"}` : "Finish a session to see your first score."}</SectionDescription>
          </SectionHeader>
          <SectionContent>{p.points.length ? <ScoreCharts points={p.points} /> : null}</SectionContent>
        </Section>
        <Section className="flex flex-col items-center">
          <SectionHeader className="w-full">
            <SectionTitle>Readiness</SectionTitle>
            <SectionDescription>Recent scores, question-area coverage and fixes done.</SectionDescription>
          </SectionHeader>
          <SectionContent className="flex w-full flex-col items-center gap-4">
            <ReadinessMeter value={p.readiness} size="lg" />
            <dl className="grid w-full grid-cols-2 gap-2 text-center text-small">
              <div className="rounded-lg bg-secondary/60 p-2">
                <dt className="text-xs text-muted-foreground">Areas covered</dt>
                <dd className="font-semibold">
                  {p.areasCovered}/{p.totalAreas}
                </dd>
              </div>
              <div className="rounded-lg bg-secondary/60 p-2">
                <dt className="text-xs text-muted-foreground">Fixes done</dt>
                <dd className="font-semibold">{p.fixesTotal ? `${p.fixesDone}/${p.fixesTotal}` : "–"}</dd>
              </div>
            </dl>
            <Button asChild className="w-full">
              <Link href={retry}>
                <Crosshair /> Retry weak spots
              </Link>
            </Button>
          </SectionContent>
        </Section>
      </div>

      <Section className="mt-5">
        <SectionHeader>
          <SectionTitle>Sessions</SectionTitle>
          <SectionDescription>Open one to replay the transcript, scores and better answers.</SectionDescription>
        </SectionHeader>
        <SectionContent>
          <ul className="divide-y">
            {p.history.map((h) => {
              const done = h.status === "completed";
              return (
                <li key={h.id}>
                  <Link href={done ? `/defend/${h.id}/verdict` : `/defend/${h.id}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-secondary/40">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary font-semibold tabular-nums">{h.score ?? "–"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-small font-medium">
                        {new Date(h.started_at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {STRICTNESS_LABEL[h.strictness]}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {done ? `${h.questions} questions${h.grade ? ` · Grade ${h.grade}` : " · verdict pending"}` : `In progress · ${h.questions}/${LENGTH_TURNS[h.length]} questions`}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </SectionContent>
      </Section>
    </>
  );
}

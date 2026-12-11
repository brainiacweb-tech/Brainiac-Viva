import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpenCheck, CheckCircle2, Circle, FileUp, Gavel, Hand, Hourglass, School } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { ReadinessMeter } from "@/components/progress/readiness-meter";
import { firstName, requireProfile } from "@/lib/auth";
import { loadProgress } from "@/lib/data/progress";
import { daysUntil, getCurrentProject } from "@/lib/data/projects";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const { profile, userId } = await requireProfile();
  if (profile.role === "admin") redirect("/admin");

  if (profile.role === "lecturer" && profile.lecturer_status !== "approved") {
    return <LecturerPending rejected={profile.lecturer_status === "rejected"} />;
  }

  if (profile.role === "lecturer") {
    return (
      <>
        <PageHeader title={`Welcome, ${firstName(profile)}`} description="Your Defense Rooms and cohort readiness live here." />
        <Section>
          <SectionHeader>
            <SectionTitle>Create your first Defense Room</SectionTitle>
            <SectionDescription>Share a join code with your cohort, set the rubric, and watch readiness grow.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <Button asChild>
              <Link href="/lecturer/rooms">
                <School /> Go to Rooms
              </Link>
            </Button>
          </SectionContent>
        </Section>
      </>
    );
  }

  const supabase = await createClient();
  const { current } = await getCurrentProject(supabase, userId);
  const [progress, coach] = current
    ? await Promise.all([
        loadProgress(supabase, userId, current.id),
        supabase.from("coach_outputs").select("id", { count: "exact", head: true }).eq("project_id", current.id),
      ])
    : [null, null];
  const days = current ? daysUntil(current.defense_date) : null;

  const steps = [
    { done: Boolean(current?.analysis), icon: FileUp, title: "Create your project & upload chapters", href: "/project", cta: "Set up project" },
    { done: (coach?.count ?? 0) > 0, icon: BookOpenCheck, title: "Review your coaching pack", href: "/coach", cta: "Open coach" },
    { done: Boolean(progress?.lastVerdict), icon: Gavel, title: "Take your first mock defense", href: "/defend", cta: "Face the panel" },
  ];
  const next = steps.findIndex((s) => !s.done);

  return (
    <>
      <PageHeader icon={Hand} title={`Hi ${firstName(profile)}`} description={
          days !== null && days >= 0
            ? `${days === 0 ? "Defense day is today" : `${days} day${days === 1 ? "" : "s"} to your defense`}. Chale, breathe. You know this project better than anyone.`
            : "Chale, breathe. You know this project better than anyone."
        }
      />
      <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
        <Section>
          <SectionHeader>
            <SectionTitle>Your path to defense day</SectionTitle>
            <SectionDescription>Three steps. Do them in order the first time.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <ol className="space-y-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex items-center gap-4 rounded-xl border bg-background/60 p-4">
                  {s.done ? <CheckCircle2 className="size-6 shrink-0 text-success" aria-label="Done" /> : <Circle className="size-6 shrink-0 text-border" aria-label="Not done" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">Step {i + 1}</p>
                    <p className="font-medium">{s.title}</p>
                  </div>
                  <Button asChild size="sm" variant={i === next ? "default" : "ghost"} className="h-11 shrink-0">
                    <Link href={s.href} aria-label={s.cta}>
                      <ArrowRight />
                    </Link>
                  </Button>
                </li>
              ))}
            </ol>
          </SectionContent>
        </Section>
        <Section className="flex flex-col">
          <SectionHeader>
            <SectionTitle>Readiness</SectionTitle>
            <SectionDescription>Combines your recent scores, question coverage and fixes done.</SectionDescription>
          </SectionHeader>
          <SectionContent className="flex flex-1 flex-col items-center justify-center pb-8">
            <ReadinessMeter value={progress?.readiness ?? 0} />
            <p className="mt-4 text-center text-small text-muted-foreground">
              {!current ? "Upload your chapters to start the meter." : progress?.lastVerdict ? `Last score: ${progress.lastVerdict.score}/100 (Grade ${progress.lastVerdict.grade}).` : "Take a mock defense to move the meter."}
            </p>
          </SectionContent>
        </Section>
      </div>
    </>
  );
}

function LecturerPending({ rejected }: { rejected: boolean }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-accent/20 text-foreground">
        <Hourglass className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-[1.75rem] font-semibold leading-tight">
        {rejected ? "We couldn't verify your lecturer account" : "We're verifying your lecturer account"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {rejected
          ? "If you think this is a mistake, contact us via brainiactechhub.dev with your staff details."
          : "An admin will approve you shortly so students' data stays protected. We'll unlock Defense Rooms and Live Grading as soon as you're approved."}
      </p>
      <p className="mt-6 rounded-lg bg-secondary px-4 py-3 text-small text-secondary-foreground">
        Your students can already join your room with its join code once it&apos;s created.
      </p>
    </div>
  );
}

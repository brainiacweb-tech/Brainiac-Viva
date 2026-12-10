import type { Metadata } from "next";
import { BookOpenCheck, BrainCircuit, FileUp } from "lucide-react";
import { CoachHub } from "@/components/coach/coach-hub";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { requireProfile } from "@/lib/auth";
import { getCurrentProject, listDocuments } from "@/lib/data/projects";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Coach Me" };
export const maxDuration = 300;

export default async function CoachPage() {
  const { userId } = await requireProfile();
  const supabase = await createClient();
  const { current } = await getCurrentProject(supabase, userId);

  if (!current) {
    return (
      <>
        <PageHeader icon={BookOpenCheck} title="Coach Me" />
        <EmptyState icon={FileUp} title="Your coaching pack unlocks with your chapters" body="Create your project and upload your chapters. Chapter 3 unlocks methodology questions, Chapter 4 findings questions." action={{ href: "/project", label: "Set up project" }} />
      </>
    );
  }
  const docs = await listDocuments(supabase, current.id);
  if (!docs.some((d) => d.status === "parsed")) {
    return (
      <>
        <PageHeader icon={BookOpenCheck} title="Coach Me" description={current.title} />
        <EmptyState icon={FileUp} title="Upload your chapters first" body="Upload your Chapter 3 to unlock methodology questions, and Chapter 4 for findings questions." action={{ href: "/project", label: "Upload chapters" }} />
      </>
    );
  }
  if (!current.analysis) {
    return (
      <>
        <PageHeader icon={BookOpenCheck} title="Coach Me" description={current.title} />
        <EmptyState icon={BrainCircuit} title="Run your Project Analysis" body="The coach builds on the analysis of your project. It takes about a minute." action={{ href: "/project", label: "Go to my project" }} />
      </>
    );
  }

  const [{ data: outputs }, { data: fixStatus }] = await Promise.all([
    supabase.from("coach_outputs").select("section, content, created_at").eq("project_id", current.id).order("created_at", { ascending: false }),
    supabase.from("fix_status").select("item_key, done").eq("project_id", current.id),
  ]);
  const latest = (section: string) => {
    const row = (outputs ?? []).find((o) => o.section === section);
    return row ? ({ content: row.content, created_at: row.created_at as string } as never) : null;
  };

  return (
    <>
      <PageHeader icon={BookOpenCheck} title="Coach Me" description="Everything here comes from your own documents. It helps you explain your work; it never writes it for you." />
      <CoachHub
        projectId={current.id}
        hasSlides={docs.some((d) => d.kind === "slides" && d.status === "parsed")}
        pitch={latest("pitch")}
        slides={latest("slides")}
        questions={latest("questions")}
        fixes={latest("fixes")}
        slideReview={latest("slide_review")}
        glossary={latest("glossary")}
        fixDone={(fixStatus ?? []).filter((f) => f.done).map((f) => f.item_key as string)}
      />
    </>
  );
}

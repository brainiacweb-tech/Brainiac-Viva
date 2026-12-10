import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, FolderOpen, Plus, ShieldCheck } from "lucide-react";
import { AnalysisPanel } from "@/components/project/analysis-panel";
import { DangerZone } from "@/components/project/danger-zone";
import { DocumentList } from "@/components/project/document-list";
import { ProjectForm } from "@/components/project/project-form";
import { ProjectSwitcher } from "@/components/project/project-switcher";
import { Uploader } from "@/components/project/uploader";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { daysUntil, getCurrentProject, listDocuments } from "@/lib/data/projects";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Project" };
export const maxDuration = 120; // document parsing runs in this route's server actions

export default async function ProjectPage() {
  const { userId, profile } = await requireProfile();
  const supabase = await createClient();
  const { current, projects } = await getCurrentProject(supabase, userId);

  if (!current) {
    return (
      <>
        <PageHeader icon={FolderOpen} title="Set up your project" description="Tell us what you're defending. You can edit all of this later." />
        <Card className="max-w-2xl">
          <CardContent className="pt-5 sm:pt-6">
            <ProjectForm defaultLevel={profile.level} defaultDepartment={profile.programme ?? profile.department} />
          </CardContent>
        </Card>
        <PrivacyNote />
      </>
    );
  }

  const docs = await listDocuments(supabase, current.id);
  const days = daysUntil(current.defense_date);
  const isOwner = current.owner_id === userId;

  return (
    <>
      <PageHeader icon={FolderOpen} title={current.title} description={[current.level, current.department].filter(Boolean).join(" · ") || undefined}>
        <div className="flex flex-wrap items-center gap-2">
          {days !== null && (
            <Badge variant={days <= 7 && days >= 0 ? "accent" : "outline"} className="h-9 px-3 text-small">
              <CalendarDays className="size-4" aria-hidden />
              {days > 0 ? `${days} days to defense` : days === 0 ? "Defense is today" : "Defense date passed"}
            </Badge>
          )}
          {projects.length > 1 && <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, title: p.title }))} currentId={current.id} />}
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link href="/project/new">
              <Plus /> New
            </Link>
          </Button>
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>Chapters (PDF or Word) and your slides. The more of the thesis you upload, the sharper the panel.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <DocumentList docs={docs} />
              <Uploader projectId={current.id} />
            </CardContent>
          </Card>
          <AnalysisPanel projectId={current.id} analysis={current.analysis} status={current.status} hasDocs={docs.length > 0} />
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-body">Project details</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectForm initial={current} />
            </CardContent>
          </Card>
          <PrivacyNote />
          {isOwner && <DangerZone projectId={current.id} title={current.title} />}
        </aside>
      </div>
    </>
  );
}

function PrivacyNote() {
  return (
    <p className="mt-6 flex items-start gap-2 rounded-lg bg-secondary/60 px-4 py-3 text-small text-secondary-foreground lg:mt-0">
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      Your documents are private to you and your group. Delete anytime.
    </p>
  );
}

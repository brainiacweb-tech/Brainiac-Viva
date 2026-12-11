import type { Metadata } from "next";
import { FolderOpen, FolderPlus, ShieldCheck } from "lucide-react";
import { ProjectSetup } from "@/components/project/project-setup";
import { PageHeader } from "@/components/shell/page-header";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New project" };
export const maxDuration = 120; // document parsing runs in this route's server actions

export default async function NewProjectPage() {
  const { userId, profile } = await requireProfile();
  const supabase = await createClient();
  const { count } = await supabase.from("project_members").select("project_id", { count: "exact", head: true }).eq("user_id", userId);
  const first = !count;
  return (
    <>
      {first ? (
        <PageHeader icon={FolderOpen} title="Set up your project" description="Upload your thesis and we'll set everything up from it. You can edit all of this later." />
      ) : (
        <PageHeader icon={FolderPlus} title="New project" description="Most students have one. Create another if you're defending more than one piece of work." />
      )}
      <ProjectSetup defaultLevel={profile.level} defaultDepartment={profile.programme ?? profile.department} />
      <p className="mt-6 flex max-w-2xl items-start gap-2 rounded-lg bg-secondary/60 px-4 py-3 text-small text-secondary-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
        Your documents are private to you and your group. Delete anytime.
      </p>
    </>
  );
}

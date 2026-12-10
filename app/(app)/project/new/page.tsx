import type { Metadata } from "next";
import { FolderPlus } from "lucide-react";
import { ProjectForm } from "@/components/project/project-form";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const { profile } = await requireProfile();
  return (
    <>
      <PageHeader icon={FolderPlus} title="New project" description="Most students have one. Create another if you're defending more than one piece of work." />
      <Card className="max-w-2xl">
        <CardContent className="pt-5 sm:pt-6">
          <ProjectForm defaultLevel={profile.level} defaultDepartment={profile.programme ?? profile.department} />
        </CardContent>
      </Card>
    </>
  );
}

import type { Metadata } from "next";
import { FileUp } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "My Project" };

export default function ProjectPage() {
  return (
    <>
      <PageHeader title="My Project" description="Your documents are private to you and your group. Delete anytime." />
      <EmptyState
        icon={FileUp}
        title="No project yet"
        body="Create your project and upload your chapters (PDF or Word) and slides. We'll map out your problem, methods and findings."
      />
    </>
  );
}

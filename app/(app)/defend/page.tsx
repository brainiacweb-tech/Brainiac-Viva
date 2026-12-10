import type { Metadata } from "next";
import { Gavel } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Mock Defense" };

export default function DefendPage() {
  return (
    <>
      <PageHeader title="Mock Defense" description="Dr. Mensah, Prof. Owusu and Dr. Asante are ready." />
      <EmptyState
        icon={Gavel}
        title="The panel needs to read your work first"
        body="Upload at least one chapter so the panel can ask about your project — they never invent facts about it."
        action={{ href: "/project", label: "Set up project" }}
      />
    </>
  );
}

import type { Metadata } from "next";
import { BookOpenCheck } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Coach Me" };

export default function CoachPage() {
  return (
    <>
      <PageHeader title="Coach Me" description="Pitches, slide script, likely questions and your fix-list." />
      <EmptyState
        icon={BookOpenCheck}
        title="Your coaching pack unlocks with your chapters"
        body="Upload your Chapter 3 to unlock methodology questions, and Chapter 4 for findings questions."
        action={{ href: "/project", label: "Upload chapters" }}
      />
    </>
  );
}

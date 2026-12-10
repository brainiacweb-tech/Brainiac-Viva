"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteProject } from "@/app/(app)/project/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function DangerZone({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="rounded-xl border border-danger/30 p-4">
      <p className="font-medium">Delete project</p>
      <p className="mt-1 text-small text-muted-foreground">Removes every document, coaching pack, mock defense and score for this project. This cannot be undone.</p>
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
      <Button
        variant="outline"
        size="sm"
        className="mt-3 border-danger/40 text-danger hover:bg-danger/10"
        disabled={pending}
        onClick={() => {
          if (prompt(`Type DELETE to permanently delete "${title}".`) !== "DELETE") return;
          start(async () => {
            const res = await deleteProject(projectId);
            if (!res.ok) setError(res.error);
            else router.push("/home");
          });
        }}
      >
        {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete project
      </Button>
    </div>
  );
}

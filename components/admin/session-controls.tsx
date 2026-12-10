"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eraser, Square } from "lucide-react";
import { abandonSession, closeStaleSessions } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";

export function SessionControls({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      className="h-8"
      disabled={pending}
      onClick={() =>
        confirm("End this session? It will be marked abandoned and no verdict is produced.") &&
        start(async () => {
          const r = await abandonSession(id);
          if (!r.ok) alert(r.error);
          router.refresh();
        })
      }
    >
      <Square /> End
    </Button>
  );
}

export function StaleSessionsButton({ stale }: { stale: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <Button
        variant="outline"
        disabled={pending || stale === 0}
        onClick={() =>
          confirm(`Close ${stale} session(s) that have been open for over 6 hours?`) &&
          start(async () => {
            const r = await closeStaleSessions(6);
            setMsg(r.ok ? `Closed ${"changed" in r ? (r.changed ?? 0) : 0} session(s).` : (r.error ?? "Failed."));
            router.refresh();
          })
        }
      >
        <Eraser /> Close stuck sessions{stale ? ` (${stale})` : ""}
      </Button>
      {msg && (
        <p className="text-xs text-muted-foreground" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}

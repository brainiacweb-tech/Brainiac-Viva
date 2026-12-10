"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Strictness } from "@/lib/panel/config";
import type { Panelist } from "@/lib/panel/panelists";
import { DefenseRoom, type DefenseDriver } from "./defense-room";
import type { UITurn } from "./store";

interface Props {
  sessionId: string;
  title: string;
  panel: Panelist[];
  strictness: Strictness;
  totalTurns: number;
  mode: "type" | "voice";
  voiceOn: boolean;
  timeLimitMinutes: number | null;
  initialSeconds: number;
  initialTurns: UITurn[];
}

/** A saved session: every answer and question is stored server-side as you go. */
export function SessionRoom(props: Props) {
  const router = useRouter();
  const driver = useMemo<DefenseDriver>(
    () => ({
      next: (body) =>
        fetch(`/api/defense/${props.sessionId}/turn`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    }),
    [props.sessionId],
  );
  return (
    <DefenseRoom
      {...props}
      driver={driver}
      exitHref="/defend"
      onFinish={async (turns) => {
        const last = turns.at(-1);
        const res = await fetch(`/api/defense/${props.sessionId}/end`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Drop an unanswered final question so it doesn't count against the student.
          body: JSON.stringify({ dropOpen: Boolean(last && last.answer === null && !last.skipped) }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          alert(j.error ?? "Couldn't end the session. Try again.");
          throw new Error("end failed");
        }
        router.push(`/defend/${props.sessionId}/verdict`);
      }}
    />
  );
}

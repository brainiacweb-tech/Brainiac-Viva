"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Panelist } from "@/lib/panel/panelists";
import { DefenseRoom, type DefenseDriver } from "./defense-room";
import type { UITurn } from "./store";

export const DEMO_TRANSCRIPT_KEY = "bv_demo_transcript";

/** Guest demo: the transcript lives only in this tab; the server is stateless and saves nothing. */
export function GuestRoom({ title, panel }: { title: string; panel: Panelist[] }) {
  const router = useRouter();
  const driver = useMemo<DefenseDriver>(
    () => ({
      next: (body, turns) => {
        const transcript = turns.map((t, i) => {
          const isLast = i === turns.length - 1;
          const answered = isLast && t.answer === null && !t.skipped ? { answer: body.skipped ? null : (body.answer ?? null), answer_seconds: body.seconds ?? 0, skipped: Boolean(body.skipped) } : {};
          return {
            speaker: t.speaker,
            reaction: t.reaction,
            question: t.question,
            target_area: t.target_area,
            follow_up: t.follow_up,
            answer: t.answer,
            answer_seconds: t.answer_seconds,
            skipped: t.skipped,
            ...answered,
          };
        });
        return fetch("/api/demo/turn", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript }) });
      },
    }),
    [],
  );
  return (
    <DefenseRoom
      title={`${title}`}
      panel={panel}
      strictness="standard"
      totalTurns={5}
      initialTurns={[]}
      initialSeconds={0}
      voiceOn
      mode="voice"
      driver={driver}
      exitHref="/demo"
      onFinish={(turns: UITurn[]) => {
        const answered = turns.filter((t) => t.answer !== null || t.skipped);
        sessionStorage.setItem(DEMO_TRANSCRIPT_KEY, JSON.stringify(answered));
        router.push("/demo/verdict");
      }}
    />
  );
}

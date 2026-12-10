"use client";
import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { addRoomQuestion, deleteRoomQuestion } from "@/app/(app)/lecturer/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";

export function QuestionBank({ roomId, questions }: { roomId: string; questions: { id: string; area: string; question: string }[] }) {
  const [area, setArea] = useState<string>(QUESTION_AREAS[0]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-5">
      <p className="text-small text-muted-foreground">Your department&apos;s standard questions. The AI panel mixes them into defenses in this room, adapted to each project.</p>
      <div className="space-y-2 rounded-xl border bg-background/60 p-3">
        <NativeSelect value={area} onChange={(e) => setArea(e.target.value)} aria-label="Area">
          {QUESTION_AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </NativeSelect>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Why did you choose this research design over the alternatives?" maxLength={400} aria-label="Question" />
        {error && <Alert tone="error">{error}</Alert>}
        <Button
          size="sm"
          disabled={pending || text.trim().length < 8}
          onClick={() =>
            start(async () => {
              const r = await addRoomQuestion(roomId, area, text);
              if (!r.ok) return setError(r.error);
              setText("");
              setError(null);
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Plus />} Add question
        </Button>
      </div>
      {QUESTION_AREAS.map((a) => {
        const qs = questions.filter((q) => q.area === a);
        if (!qs.length) return null;
        return (
          <div key={a}>
            <h3 className="mb-2 font-semibold">{a}</h3>
            <ul className="space-y-2">
              {qs.map((q) => (
                <li key={q.id} className="flex items-start gap-2 rounded-lg border bg-card p-3 text-small">
                  <span className="flex-1">{q.question}</span>
                  <Button variant="ghost" size="icon" aria-label="Delete question" onClick={() => start(async () => void (await deleteRoomQuestion(roomId, q.id)))}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

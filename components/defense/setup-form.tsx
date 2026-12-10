"use client";
import { useState, useTransition } from "react";
import { Gavel, Keyboard, Loader2, Mic, Presentation, Target, Users } from "lucide-react";
import { createSession } from "@/app/(app)/defend/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { LENGTH_LABEL, STRICTNESS_HINT, STRICTNESS_LABEL, type SessionLength, type Strictness } from "@/lib/panel/config";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  rooms: { id: string; name: string; strictness?: Strictness }[];
  initialFocus: string[];
  canTeam: boolean;
  teamNames: string[];
}

export function SetupForm({ projectId, rooms, initialFocus, canTeam, teamNames }: Props) {
  const [strictness, setStrictness] = useState<Strictness>("standard");
  const [length, setLength] = useState<SessionLength>("quick");
  const [mode, setMode] = useState<"type" | "voice">("type");
  const [presentFirst, setPresentFirst] = useState(false);
  const [team, setTeam] = useState(false);
  const [roomId, setRoomId] = useState<string>(rooms[0]?.id ?? "");
  const [focus, setFocus] = useState<string[]>(initialFocus.filter((f) => (QUESTION_AREAS as readonly string[]).includes(f)));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const roomStrictness = rooms.find((r) => r.id === roomId)?.strictness;

  const go = () =>
    start(async () => {
      setError(null);
      const res = await createSession({
        projectId,
        strictness,
        length,
        mode,
        presentFirst,
        team,
        roomId: roomId || null,
        focusAreas: focus as (typeof QUESTION_AREAS)[number][],
      });
      if (res && !res.ok) setError(res.error);
    });

  return (
    <div className="space-y-7">
      <Group label="Panel strictness">
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(STRICTNESS_LABEL) as Strictness[]).map((k) => (
            <Choice key={k} active={strictness === k} onClick={() => setStrictness(k)} title={STRICTNESS_LABEL[k]} hint={STRICTNESS_HINT[k]} disabled={Boolean(roomStrictness)} />
          ))}
        </div>
        {roomStrictness && <p className="text-xs text-muted-foreground">Your lecturer set this room to {STRICTNESS_LABEL[roomStrictness]}.</p>}
      </Group>

      <Group label="Length">
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(LENGTH_LABEL) as SessionLength[]).map((k) => (
            <Choice key={k} active={length === k} onClick={() => setLength(k)} title={LENGTH_LABEL[k].split(" · ")[0]!} hint={LENGTH_LABEL[k].split(" · ")[1]!} />
          ))}
        </div>
      </Group>

      <Group label="How will you answer?">
        <div className="grid gap-2 sm:grid-cols-2">
          <Choice active={mode === "type"} onClick={() => setMode("type")} title="Type" hint="Quiet place or slow data" icon={Keyboard} />
          <Choice active={mode === "voice"} onClick={() => setMode("voice")} title="Voice" hint="Speak like the real thing" icon={Mic} />
        </div>
        <p className="text-xs text-muted-foreground">Either way, the panel&apos;s questions are shown as text, and you can always type.</p>
      </Group>

      <div className="space-y-3 rounded-xl border bg-card p-4">
        <Toggle icon={Presentation} label="Start with “Present your project in 3 minutes”" checked={presentFirst} onChange={setPresentFirst} />
        {canTeam && (
          <Toggle
            icon={Users}
            label={`Team defense: questions addressed to ${teamNames.join(", ")} in turn`}
            checked={team}
            onChange={setTeam}
          />
        )}
      </div>

      <Group label="Focus areas (optional)" icon={Target}>
        <div className="flex flex-wrap gap-2">
          {QUESTION_AREAS.map((a) => {
            const on = focus.includes(a);
            return (
              <button
                key={a}
                type="button"
                aria-pressed={on}
                onClick={() => setFocus(on ? focus.filter((f) => f !== a) : [...focus, a])}
                className={cn("h-11 rounded-full border px-4 text-small transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary")}
              >
                {a}
              </button>
            );
          })}
        </div>
      </Group>

      {rooms.length > 0 && (
        <Group label="Defense Room">
          <NativeSelect value={roomId} onChange={(e) => setRoomId(e.target.value)} aria-label="Defense Room">
            <option value="">Practice on my own</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">In a room, your lecturer&apos;s question bank and settings are used.</p>
        </Group>
      )}

      {error && <Alert tone="error">{error}</Alert>}
      <Button size="lg" onClick={go} disabled={pending} className="w-full sm:w-auto">
        {pending ? <Loader2 className="animate-spin" /> : <Gavel />} Enter the defense room
      </Button>
    </div>
  );
}

function Group({ label, children, icon: Icon }: { label: string; children: React.ReactNode; icon?: typeof Target }) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="mb-2.5 flex items-center gap-1.5 text-small font-semibold">
        {Icon && <Icon className="size-4 text-primary" aria-hidden />}
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function Choice({ active, onClick, title, hint, icon: Icon, disabled }: { active: boolean; onClick: () => void; title: string; hint: string; icon?: typeof Mic; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex min-h-16 items-start gap-3 rounded-xl border p-3.5 text-left transition disabled:opacity-50",
        active ? "border-primary bg-primary/8 ring-2 ring-primary/25" : "bg-card hover:bg-secondary/60",
      )}
    >
      {Icon && <Icon className={cn("mt-0.5 size-5 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden />}
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

function Toggle({ icon: Icon, label, checked, onChange }: { icon: typeof Mic; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex-1 text-small">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

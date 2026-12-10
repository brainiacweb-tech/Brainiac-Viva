"use client";
import { useState, useTransition } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { deleteRoom, updateRoom } from "@/app/(app)/lecturer/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import type { RoomRow } from "@/lib/data/cohort";
import { DEFAULT_PANEL, EXTERNAL_EXAMINER } from "@/lib/panel/panelists";
import type { RubricCriterion } from "@/lib/rubric";
import { cn } from "@/lib/utils";

export function RoomSettings({ room }: { room: RoomRow }) {
  const [name, setName] = useState(room.name);
  const [minutes, setMinutes] = useState(room.settings.time_limit_minutes ?? 15);
  const [strictness, setStrictness] = useState<string>(room.settings.strictness ?? "");
  const [focus, setFocus] = useState<string[]>(room.settings.focus_areas ?? []);
  const [external, setExternal] = useState(Boolean(room.settings.external_examiner));
  const [panel, setPanel] = useState(() =>
    [...DEFAULT_PANEL, EXTERNAL_EXAMINER].map((p) => {
      const o = room.settings.panel?.find((x) => x.id === p.id);
      return { id: p.id, name: o?.name ?? p.name, role: o?.role ?? p.role, focus: o?.focus ?? p.focus };
    }),
  );
  const [rubric, setRubric] = useState<RubricCriterion[]>(room.rubric?.length ? room.rubric : []);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const total = rubric.reduce((n, c) => n + (Number(c.weight) || 0), 0);

  const save = () =>
    start(async () => {
      setMsg(null);
      const r = await updateRoom(room.id, {
        name,
        settings: {
          time_limit_minutes: minutes,
          strictness: (strictness || undefined) as "gentle" | "standard" | "hard" | undefined,
          focus_areas: focus as (typeof QUESTION_AREAS)[number][],
          external_examiner: external,
          panel: panel.map((p) => ({ id: p.id, name: p.name, role: p.role, focus: p.focus })),
        },
        rubric: rubric.map((c) => ({ ...c, weight: Number(c.weight) || 0 })),
      });
      setMsg(r.ok ? { tone: "success", text: "Saved." } : { tone: "error", text: r.error });
    });

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="rname">Room name</Label>
          <Input id="rname" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mins">Presentation time limit (minutes)</Label>
          <Input id="mins" type="number" min={5} max={90} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="strict">Panel strictness</Label>
          <NativeSelect id="strict" value={strictness} onChange={(e) => setStrictness(e.target.value)}>
            <option value="">Student chooses</option>
            <option value="gentle">Gentle</option>
            <option value="standard">Standard</option>
            <option value="hard">Hard Prof</option>
          </NativeSelect>
        </div>
      </section>

      <section>
        <h3 className="font-semibold">Focus areas</h3>
        <p className="text-small text-muted-foreground">The panel leans on these in this room.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {QUESTION_AREAS.map((a) => {
            const on = focus.includes(a);
            return (
              <button key={a} type="button" aria-pressed={on} onClick={() => setFocus(on ? focus.filter((f) => f !== a) : [...focus, a])} className={cn("h-11 rounded-full border px-4 text-small", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary")}>
                {a}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Rubric</h3>
          <span className={cn("text-small tabular-nums", total === 100 ? "text-success" : "text-danger")}>Weights: {total}/100</span>
        </div>
        <ul className="mt-2 space-y-2">
          {rubric.map((c, i) => (
            <li key={i} className="grid grid-cols-[1fr_80px_44px] items-center gap-2">
              <Input aria-label="Criterion" value={c.label} onChange={(e) => setRubric(rubric.map((x, k) => (k === i ? { ...x, label: e.target.value, key: x.key || e.target.value.toLowerCase().replace(/\W+/g, "_") } : x)))} />
              <Input aria-label="Weight" type="number" min={0} max={100} value={c.weight} onChange={(e) => setRubric(rubric.map((x, k) => (k === i ? { ...x, weight: Number(e.target.value) } : x)))} />
              <Button variant="ghost" size="icon" aria-label={`Remove ${c.label}`} onClick={() => setRubric(rubric.filter((_, k) => k !== i))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="outline" size="sm" className="mt-2" onClick={() => setRubric([...rubric, { key: `c${Date.now()}`, label: "New criterion", weight: 0 }])}>
          <Plus /> Add criterion
        </Button>
      </section>

      <section>
        <h3 className="font-semibold">Panel</h3>
        <p className="text-small text-muted-foreground">Rename the AI panelists or change their focus. Names should be fictional.</p>
        <ul className="mt-3 space-y-3">
          {panel.map((p, i) =>
            p.id === "external" && !external ? null : (
              <li key={p.id} className="grid gap-2 rounded-xl border bg-background/60 p-3 sm:grid-cols-2">
                <Input aria-label="Panelist name" value={p.name} onChange={(e) => setPanel(panel.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                <Input aria-label="Panelist role" value={p.role} onChange={(e) => setPanel(panel.map((x, k) => (k === i ? { ...x, role: e.target.value } : x)))} />
                <Input aria-label="Panelist focus" className="sm:col-span-2" value={p.focus} onChange={(e) => setPanel(panel.map((x, k) => (k === i ? { ...x, focus: e.target.value } : x)))} />
              </li>
            ),
          )}
        </ul>
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <Switch checked={external} onCheckedChange={setExternal} />
          <span className="text-small">Add a 4th external examiner</span>
        </label>
      </section>

      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <div className="flex flex-wrap justify-between gap-2">
        <Button onClick={save} disabled={pending || total !== 100}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save room settings
        </Button>
        <Button variant="ghost" className="text-danger" onClick={() => confirm(`Delete "${room.name}"? Students stay, but lose their link to this room.`) && start(async () => void (await deleteRoom(room.id)))}>
          <Trash2 /> Delete room
        </Button>
      </div>
    </div>
  );
}

"use client";
import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Sparkles } from "lucide-react";
import { createProject, updateProject } from "@/app/(app)/project/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/api";

const LEVELS = ["BSc", "HND", "MSc", "MPhil", "Other"] as const;

interface Initial {
  id?: string;
  title?: string;
  department?: string | null;
  level?: string | null;
  defense_date?: string | null;
  abstract?: string | null;
}

interface Props {
  initial?: Initial;
  defaultLevel?: string | null;
  defaultDepartment?: string | null;
  /** Replaces the default button label ("Create project" / "Save changes"). */
  submitLabel?: string;
  /** Called after a successful save instead of the default behaviour. */
  onSaved?: () => void;
}

export function ProjectForm({ initial, defaultLevel, defaultDepartment, submitLabel, onSaved }: Props) {
  const router = useRouter();
  const editing = Boolean(initial?.id);
  const action = editing ? updateProject.bind(null, initial!.id!) : createProject;
  const [state, formAction, pending] = useActionState<ActionResult<{ id: string }> | ActionResult | undefined, FormData>(
    action as (s: unknown, f: FormData) => Promise<ActionResult<{ id: string }>>,
    undefined,
  );

  // A ref, so an inline onSaved doesn't re-run the effect (and navigate again) on every render.
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  useEffect(() => {
    if (!state?.ok) return;
    if (onSavedRef.current) onSavedRef.current();
    else if (!editing) router.push("/project");
  }, [state, editing, router]);

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Project title</Label>
        <Input id="title" name="title" required minLength={3} maxLength={300} defaultValue={initial?.title} placeholder="e.g. A Mobile App for Tracking Flood Alerts in Kumasi" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="department">Programme / department</Label>
          <Input id="department" name="department" maxLength={160} defaultValue={initial?.department ?? defaultDepartment ?? ""} placeholder="e.g. BSc Business Information Technology" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="level">Level</Label>
          <NativeSelect id="level" name="level" defaultValue={initial?.level ?? defaultLevel ?? "BSc"}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="defense_date">Defense date (if you know it)</Label>
        <Input id="defense_date" name="defense_date" type="date" defaultValue={initial?.defense_date ?? ""} className="sm:max-w-60" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="abstract">Abstract (optional)</Label>
        <Textarea id="abstract" name="abstract" maxLength={6000} rows={5} defaultValue={initial?.abstract ?? ""} placeholder="Paste your abstract. It helps the panel even before you upload chapters." />
      </div>
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      {state?.ok && editing && !onSaved && <Alert tone="success">Saved.</Alert>}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? <Loader2 className="animate-spin" /> : editing ? <Save /> : <Sparkles />}
        {submitLabel ?? (editing ? "Save changes" : "Create project")}
      </Button>
    </form>
  );
}

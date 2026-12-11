"use client";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bot, Gauge, GraduationCap, PlayCircle, Save, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { saveSettings } from "@/app/(app)/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AppSettings } from "@/lib/settings";

export function PlatformSettings({ initial }: { initial: AppSettings }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);
  const set = <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => setS((p) => ({ ...p, [k]: v }));

  const save = () => {
    if (s.maintenance_mode && !initial.maintenance_mode && !confirm("Turn on maintenance mode? Everyone except admins will see the maintenance page.")) return;
    if (!s.ai_enabled && initial.ai_enabled && !confirm("Pause all AI features? Students can't run analyses, coaching or mock defenses until you turn it back on.")) return;
    const patch = Object.fromEntries(Object.entries(s).filter(([k, v]) => initial[k as keyof AppSettings] !== v));
    start(async () => {
      const r = await saveSettings(patch);
      setMsg(r.ok ? { tone: "success", text: "Saved. Live within a few seconds." } : { tone: "error", text: r.error ?? "Couldn't save." });
      if (r.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Group icon={Wrench} title="Maintenance mode" desc="Shows a 'We'll be right back' page to everyone except admins. Use it during upgrades or incidents.">
          <Toggle id="maint" label="Maintenance mode" checked={s.maintenance_mode} onChange={(v) => set("maintenance_mode", v)} danger />
          <div className="space-y-1.5">
            <Label htmlFor="maint-msg">Message shown to users</Label>
            <Textarea id="maint-msg" rows={3} maxLength={300} value={s.maintenance_message} onChange={(e) => set("maintenance_message", e.target.value)} />
          </div>
        </Group>

        <Group icon={Bot} title="AI features" desc="A kill switch for every Claude call: analyses, coaching, the panel, verdicts and live grading. Use it if costs spike or the API has an outage.">
          <Toggle id="ai" label="AI features on" checked={s.ai_enabled} onChange={(v) => set("ai_enabled", v)} />
        </Group>

        <Group icon={PlayCircle} title="Guest demo" desc="The no-sign-in demo defense on the landing page. Each network still gets a small daily limit.">
          <Toggle id="demo" label="Guest demo on" checked={s.demo_enabled} onChange={(v) => set("demo_enabled", v)} />
        </Group>

        <Group icon={GraduationCap} title="Lecturer sign-ups" desc="Whether new users can request lecturer access at onboarding. Existing lecturers aren't affected.">
          <Toggle id="lect" label="Accept lecturer requests" checked={s.lecturer_signups} onChange={(v) => set("lecturer_signups", v)} />
        </Group>

        <Group icon={Gauge} title="Limits" desc="Free-tier allowance and a multiplier on every daily AI limit (Pro already gets 4x on top).">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="free">Free mock defenses per student</Label>
              <Input id="free" type="number" min={0} max={50} value={s.free_defenses} onChange={(e) => set("free_defenses", Math.max(0, Math.min(50, Number(e.target.value) || 0)))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mult">Daily limit multiplier</Label>
              <Input id="mult" type="number" min={0.1} max={20} step={0.1} value={s.cap_multiplier} onChange={(e) => set("cap_multiplier", Math.max(0.1, Math.min(20, Number(e.target.value) || 1)))} />
              <p className="text-xs text-muted-foreground">1 = normal, 0.5 = half, 2 = double.</p>
            </div>
          </div>
        </Group>
      </div>

      {/* Floats above the content only while there is something to save, so it never covers the settings otherwise. */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3",
          dirty && "sticky bottom-20 z-20 shadow-lg lg:bottom-4",
        )}
      >
        <Button onClick={save} disabled={!dirty || pending}>
          <Save /> {pending ? "Saving..." : "Save changes"}
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setS(initial)} disabled={pending}>
            Undo
          </Button>
        )}
        {msg && <Alert tone={msg.tone} className="flex-1 py-2">{msg.text}</Alert>}
        {!msg && !dirty && <span className="text-small text-muted-foreground">No unsaved changes.</span>}
      </div>
    </div>
  );
}

function Group({ icon: Icon, title, desc, children }: { icon: LucideIcon; title: string; desc: string; children: React.ReactNode }) {
  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="flex items-center gap-2 text-body">
          <Icon className="size-4 text-accent" aria-hidden /> {title}
        </SectionTitle>
        <SectionDescription>{desc}</SectionDescription>
      </SectionHeader>
      <SectionContent className="space-y-4">{children}</SectionContent>
    </Section>
  );
}

function Toggle({ id, label, checked, onChange, danger }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <Label htmlFor={id} className="cursor-pointer">
        {label}
        <span className={`ml-2 text-xs ${checked ? (danger ? "text-danger" : "text-success") : "text-muted-foreground"}`}>{checked ? "On" : "Off"}</span>
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

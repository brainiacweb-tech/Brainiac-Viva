"use client";
import { useTheme } from "next-themes";
import { useEffect, useState, useTransition } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { updateVoiceSetting } from "@/app/(app)/settings/actions";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function SettingsForm({ voice: initialVoice }: { voice: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [voice, setVoice] = useState(initialVoice);
  const [pending, start] = useTransition();
  useEffect(() => setMounted(true), []);

  return (
    <div className="divide-y rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-4 p-5">
        <div>
          <p id="voice-label" className="font-medium">Panel voices</p>
          <p className="text-small text-muted-foreground">Panelists read questions aloud. Captions are always shown.</p>
        </div>
        <Switch
          aria-labelledby="voice-label"
          checked={voice}
          disabled={pending}
          onCheckedChange={(v) => {
            setVoice(v);
            start(async () => {
              await updateVoiceSetting({ voice: v });
            });
          }}
        />
      </div>
      <fieldset className="p-5">
        <legend className="font-medium">Theme</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              ["dark", Moon, "Dark"],
              ["light", Sun, "Light"],
              ["system", Monitor, "System"],
            ] as const
          ).map(([value, Icon, label]) => {
            const active = mounted && theme === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(value)}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-lg border text-small font-medium transition",
                  active ? "border-primary bg-primary/8 text-primary" : "hover:bg-secondary",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

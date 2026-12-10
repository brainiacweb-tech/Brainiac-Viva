"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Megaphone, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Banner {
  id: string;
  title: string;
  body: string;
  tone: "info" | "success" | "warning";
}

const STYLE = {
  info: { icon: Megaphone, cls: "border-primary/30 bg-primary/8" },
  success: { icon: CheckCircle2, cls: "border-success/30 bg-success/8" },
  warning: { icon: TriangleAlert, cls: "border-warning/40 bg-warning/12" },
};
const KEY = "bv-dismissed-announcements";

/** Admin announcements at the top of the app. Dismissals are remembered on this device. */
export function AnnouncementBanner({ items, preview = false }: { items: Banner[]; preview?: boolean }) {
  const [hidden, setHidden] = useState<string[] | null>(preview ? [] : null);
  useEffect(() => {
    if (preview) return;
    try {
      setHidden(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      setHidden([]);
    }
  }, [preview]);
  if (hidden === null) return null; // wait for localStorage so dismissed banners never flash
  const shown = items.filter((i) => !hidden.includes(i.id));
  if (shown.length === 0) return null;
  const dismiss = (id: string) => {
    const next = [...hidden, id].slice(-50);
    setHidden(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  return (
    <div className={cn("space-y-2", !preview && "mb-6")}>
      {shown.map((a) => {
        const { icon: Icon, cls } = STYLE[a.tone];
        return (
          <div key={a.id} role="status" className={cn("flex items-start gap-3 rounded-xl border px-4 py-3", cls)}>
            <Icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{a.title}</p>
              {a.body && <p className="text-small text-muted-foreground">{a.body}</p>}
            </div>
            {!preview && (
              <button type="button" onClick={() => dismiss(a.id)} className="-m-2 grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary" aria-label="Dismiss announcement">
                <X className="size-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

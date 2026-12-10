"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function RoomTabs({ tabs }: { tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [tab, setTab] = useState(tabs[0]!.id);
  return (
    <div className="space-y-5">
      <div role="tablist" className="inline-flex gap-1 rounded-xl border bg-card p-1">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("h-11 rounded-lg px-4 text-small", tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={tab !== t.id}>
          {t.content}
        </div>
      ))}
    </div>
  );
}

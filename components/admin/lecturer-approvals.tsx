"use client";
import { useTransition } from "react";
import { Check, X } from "lucide-react";
import { setLecturerStatus } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";

export function LecturerApprovals({ rows }: { rows: { id: string; name: string; email: string; department: string }[] }) {
  const [pending, start] = useTransition();
  if (!rows.length) return <p className="text-small text-muted-foreground">Nobody is waiting.</p>;
  return (
    <ul className="divide-y">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-small font-medium">{r.name}</p>
            <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {r.email}
              {r.department ? ` · ${r.department}` : ""}
            </p>
          </div>
          <Button size="sm" disabled={pending} onClick={() => start(async () => void (await setLecturerStatus(r.id, "approved")))}>
            <Check /> Approve
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(async () => void (await setLecturerStatus(r.id, "rejected")))}>
            <X /> Reject
          </Button>
        </li>
      ))}
    </ul>
  );
}

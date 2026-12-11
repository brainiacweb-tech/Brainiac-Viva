"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Ban, Check, Crown, Download, Search, X } from "lucide-react";
import { bulkUsers, setLecturerStatus, setUserPro, setUserRole } from "@/app/(app)/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "student" | "lecturer" | "admin" | null;
  lecturerStatus: "pending" | "approved" | "rejected" | null;
  isPro: boolean;
  onboarded: boolean;
  institution: string | null;
  department: string | null;
  createdAt: string;
  sessions: number;
  bestScore: number | null;
  isMe: boolean;
  suspended: boolean;
}

const BULK = [
  ["pro_on", "Grant Pro"],
  ["pro_off", "Remove Pro"],
  ["approve", "Approve lecturers"],
  ["reject", "Reject lecturers"],
  ["suspend", "Suspend"],
  ["unsuspend", "Unsuspend"],
] as const;

const FILTERS = [
  ["all", "Everyone"],
  ["student", "Students"],
  ["lecturer", "Lecturers"],
  ["pending", "Lecturers waiting"],
  ["admin", "Admins"],
  ["pro", "Pro"],
  ["new", "Not onboarded"],
  ["suspended", "Suspended"],
] as const;

export function UsersTable({ rows }: { rows: AdminUserRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (needle && !`${r.name} ${r.email} ${r.institution ?? ""} ${r.department ?? ""}`.toLowerCase().includes(needle)) return false;
      if (filter === "student") return r.role === "student";
      if (filter === "lecturer") return r.role === "lecturer";
      if (filter === "pending") return r.role === "lecturer" && r.lecturerStatus === "pending";
      if (filter === "admin") return r.role === "admin";
      if (filter === "pro") return r.isPro;
      if (filter === "new") return !r.onboarded;
      if (filter === "suspended") return r.suspended;
      return true;
    });
  }, [rows, q, filter]);

  const selectable = shown.filter((r) => r.role !== "admin").map((r) => r.id);
  const allOn = selectable.length > 0 && selectable.every((id) => selected.has(id));
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const runBulk = (op: (typeof BULK)[number][0], label: string) => {
    const ids = [...selected];
    if (!ids.length || !confirm(`${label} for ${ids.length} selected user(s)?`)) return;
    start(async () => {
      setError(null);
      setNote(null);
      const r = await bulkUsers(ids, op);
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      setNote(`${label}: ${"changed" in r ? (r.changed ?? 0) : 0} user(s) updated.`);
      setSelected(new Set());
    });
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
    });

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Name", "Email", "Role", "Lecturer status", "Suspended", "Pro", "Institution", "Department", "Joined", "Mock defenses", "Best score"];
    const lines = shown.map((r) => [r.name, r.email, r.role ?? "onboarding", r.lecturerStatus ?? "", r.suspended ? "Yes" : "No", r.isPro ? "Yes" : "No", r.institution, r.department, r.createdAt.slice(0, 10), r.sessions, r.bestScore ?? ""].map(esc).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv" }));
    a.download = `brainiac-viva-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, university" className="pl-9" aria-label="Search users" />
        </div>
        <NativeSelect value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter users" className="w-auto">
          {FILTERS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download /> Export CSV
        </Button>
      </div>
      <p className="text-small text-muted-foreground">
        {shown.length} of {rows.length} users
      </p>
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 p-2.5" role="region" aria-label="Bulk actions">
          <span className="px-1 text-small font-medium">{selected.size} selected</span>
          {BULK.map(([op, label]) => (
            <Button key={op} size="sm" variant={op === "suspend" ? "destructive" : "outline"} className="h-8" disabled={pending} onClick={() => runBulk(op, label)}>
              {label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" className="h-8" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}
      {note && <Alert tone="success">{note}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="md:overflow-x-auto md:rounded-xl md:border">
        <table className="stack-table w-full text-small md:min-w-[860px]">
          <thead className="bg-secondary/60 text-left text-muted-foreground">
            <tr>
              <th scope="col" className="w-10 px-3 py-2">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={allOn}
                  onChange={() => setSelected(allOn ? new Set() : new Set(selectable))}
                  aria-label="Select all shown users"
                />
              </th>
              <th scope="col" className="px-3 py-2 font-medium">User</th>
              <th scope="col" className="px-3 py-2 font-medium">Role</th>
              <th scope="col" className="px-3 py-2 font-medium">Institution</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Defenses</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Best</th>
              <th scope="col" className="px-3 py-2 font-medium">Plan</th>
              <th scope="col" className="px-3 py-2 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => {
              const locked = r.role === "admin";
              return (
                <tr key={r.id} className={cn("bg-card align-top", r.suspended && "opacity-70")}>
                  <td data-stack="check" className="px-3 py-3">
                    {!locked && (
                      <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} />
                    )}
                  </td>
                  <td data-stack="title" className="px-3 py-2.5">
                    <p className="font-medium">
                      <Link href={`/admin/users/${r.id}`} className="underline-offset-2 hover:underline">
                        {r.name}
                      </Link>{" "}
                      {r.isMe && <span className="text-xs text-muted-foreground">(you)</span>}
                      {r.suspended && (
                        <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-danger/15 px-2 py-0.5 text-xs text-danger">
                          <Ban className="size-3" aria-hidden /> Suspended
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                  </td>
                  <td data-label="Role" className="px-3 py-2.5">
                    {locked || !r.role ? (
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs", locked ? "bg-primary text-primary-foreground" : "bg-secondary")}>{locked ? "Admin" : "Onboarding"}</span>
                    ) : (
                      <div className="space-y-1.5">
                        <NativeSelect
                          value={r.role}
                          disabled={pending}
                          onChange={(e) => {
                            const next = e.target.value as "student" | "lecturer";
                            if (confirm(`Make ${r.name} a ${next}?${next === "lecturer" ? " They'll be approved straight away." : ""}`)) run(() => setUserRole(r.id, next));
                          }}
                          aria-label={`Role for ${r.name}`}
                          className="h-9 w-32"
                        >
                          <option value="student">Student</option>
                          <option value="lecturer">Lecturer</option>
                        </NativeSelect>
                        {r.role === "lecturer" && (
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs capitalize",
                                r.lecturerStatus === "approved" ? "bg-success/15 text-success" : r.lecturerStatus === "rejected" ? "bg-danger/15 text-danger" : "bg-warning/20",
                              )}
                            >
                              {r.lecturerStatus ?? "pending"}
                            </span>
                            {r.lecturerStatus !== "approved" && (
                              <Button size="sm" variant="ghost" className="h-8 px-2" disabled={pending} onClick={() => run(() => setLecturerStatus(r.id, "approved"))}>
                                <Check /> Approve
                              </Button>
                            )}
                            {r.lecturerStatus !== "rejected" && (
                              <Button size="sm" variant="ghost" className="h-8 px-2 text-danger" disabled={pending} onClick={() => run(() => setLecturerStatus(r.id, "rejected"))}>
                                <X /> {r.lecturerStatus === "approved" ? "Revoke" : "Reject"}
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td data-label="Institution" className="px-3 py-2.5">
                    <div>
                      <p>{r.institution ?? "–"}</p>
                      {r.department && <p className="text-xs text-muted-foreground">{r.department}</p>}
                    </div>
                  </td>
                  <td data-label="Defenses" className="px-3 py-2.5 text-right tabular-nums">{r.sessions}</td>
                  <td data-label="Best score" className="px-3 py-2.5 text-right tabular-nums">{r.bestScore ?? "–"}</td>
                  <td data-label="Plan" className="px-3 py-2.5">
                    {locked ? (
                      <span className="text-xs text-muted-foreground">Unlimited</span>
                    ) : (
                      <Button
                        size="sm"
                        variant={r.isPro ? "default" : "outline"}
                        className="h-8"
                        disabled={pending}
                        aria-pressed={r.isPro}
                        onClick={() => run(() => setUserPro(r.id, !r.isPro))}
                      >
                        <Crown /> {r.isPro ? "Pro" : "Free"}
                      </Button>
                    )}
                  </td>
                  <td data-label="Joined" className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">
                  No users match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

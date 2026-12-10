"use client";
import { useMemo, useState, useTransition } from "react";
import { Check, Crown, Download, Search, X } from "lucide-react";
import { setLecturerStatus, setUserPro, setUserRole } from "@/app/(app)/admin/actions";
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
}

const FILTERS = [
  ["all", "Everyone"],
  ["student", "Students"],
  ["lecturer", "Lecturers"],
  ["pending", "Lecturers waiting"],
  ["admin", "Admins"],
  ["pro", "Pro"],
  ["new", "Not onboarded"],
] as const;

export function UsersTable({ rows }: { rows: AdminUserRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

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
      return true;
    });
  }, [rows, q, filter]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
    });

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Name", "Email", "Role", "Lecturer status", "Pro", "Institution", "Department", "Joined", "Mock defenses", "Best score"];
    const lines = shown.map((r) => [r.name, r.email, r.role ?? "onboarding", r.lecturerStatus ?? "", r.isPro ? "Yes" : "No", r.institution, r.department, r.createdAt.slice(0, 10), r.sessions, r.bestScore ?? ""].map(esc).join(","));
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
      {error && <Alert tone="error">{error}</Alert>}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[860px] text-small">
          <thead className="bg-secondary/60 text-left text-muted-foreground">
            <tr>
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
                <tr key={r.id} className="bg-card align-top">
                  <td className="px-3 py-2.5">
                    <p className="font-medium">
                      {r.name} {r.isMe && <span className="text-xs text-muted-foreground">(you)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                  </td>
                  <td className="px-3 py-2.5">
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
                  <td className="px-3 py-2.5">
                    <p>{r.institution ?? "–"}</p>
                    {r.department && <p className="text-xs text-muted-foreground">{r.department}</p>}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.sessions}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.bestScore ?? "–"}</td>
                  <td className="px-3 py-2.5">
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
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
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

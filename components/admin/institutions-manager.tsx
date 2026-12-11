"use client";
import { useState, useTransition } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { addInstitution, deleteInstitution, renameInstitution } from "@/app/(app)/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";

interface Inst {
  id: string;
  name: string;
  country: string;
  users: number;
}

export function InstitutionsManager({ institutions, suggestions }: { institutions: Inst[]; suggestions: { name: string; count: number }[] }) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState("Ghana");
  const [editing, setEditing] = useState<{ id: string; name: string; country: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      after?.();
    });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Section>
        <SectionHeader>
          <SectionTitle className="text-body">{institutions.length} institutions</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <ul className="divide-y">
            {institutions.map((i) =>
              editing?.id === i.id ? (
                <li key={i.id} className="flex flex-wrap items-center gap-2 py-2">
                  <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Institution name" className="min-w-48 flex-1" />
                  <Input value={editing.country} onChange={(e) => setEditing({ ...editing, country: e.target.value })} aria-label="Country" className="w-28" />
                  <Button size="icon" aria-label="Save" disabled={pending} onClick={() => run(() => renameInstitution(i.id, editing.name, editing.country), () => setEditing(null))}>
                    <Check />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Cancel" onClick={() => setEditing(null)}>
                    <X />
                  </Button>
                </li>
              ) : (
                <li key={i.id} className="flex items-center gap-2 py-2 text-small">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium [overflow-wrap:anywhere]">{i.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {i.country} · {i.users} user{i.users === 1 ? "" : "s"}
                    </span>
                  </span>
                  <Button size="icon" variant="ghost" aria-label={`Rename ${i.name}`} onClick={() => setEditing({ id: i.id, name: i.name, country: i.country })}>
                    <Pencil />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-danger"
                    aria-label={`Delete ${i.name}`}
                    disabled={pending}
                    onClick={() =>
                      confirm(`Delete "${i.name}"?${i.users ? ` ${i.users} user(s) will have no institution set.` : ""}`) && run(() => deleteInstitution(i.id))
                    }
                  >
                    <Trash2 />
                  </Button>
                </li>
              ),
            )}
          </ul>
        </SectionContent>
      </Section>

      <div className="space-y-5">
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Add an institution</SectionTitle>
          </SectionHeader>
          <SectionContent className="space-y-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. University of Mines and Technology" aria-label="New institution name" />
            <Input value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" />
            <Button disabled={pending || name.trim().length < 3} onClick={() => run(() => addInstitution(name, country), () => setName(""))}>
              <Plus /> Add
            </Button>
          </SectionContent>
        </Section>
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Typed in by users</SectionTitle>
            <SectionDescription>Names entered at onboarding that aren&apos;t in the list. Check the spelling, then add.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            {suggestions.length === 0 ? (
              <p className="text-small text-muted-foreground">Nothing waiting.</p>
            ) : (
              <ul className="space-y-2">
                {suggestions.map((s) => (
                  <li key={s.name} className="flex items-center gap-2 text-small">
                    <span className="flex-1">
                      {s.name} <span className="text-xs text-muted-foreground">({s.count})</span>
                    </span>
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => setName(s.name)}>
                      Use
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </SectionContent>
        </Section>
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </div>
  );
}

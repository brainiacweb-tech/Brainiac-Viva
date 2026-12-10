"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, FileText, Loader2, Presentation, Trash2 } from "lucide-react";
import { deleteDocument } from "@/app/(app)/project/actions";
import { Badge } from "@/components/ui/badge";
import type { DocumentMeta } from "@/lib/data/projects";

const KIND_LABEL = { chapters: "Chapters", slides: "Slides", other: "Other" } as const;

export function DocumentList({ docs }: { docs: DocumentMeta[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  if (docs.length === 0) return null;
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {docs.map((d) => {
        const Icon = d.kind === "slides" ? Presentation : FileText;
        return (
          <li key={d.id} className="p-3 sm:p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{d.file_name}</p>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{KIND_LABEL[d.kind]}</Badge>
                  {d.pages ? `${d.pages} ${d.kind === "slides" ? "slides" : "pages"}` : null}
                  {d.chapters?.length ? ` · ${d.chapters.length} sections` : null}
                </p>
              </div>
              {d.chapters && d.chapters.length > 1 && (
                <button
                  type="button"
                  onClick={() => setOpen(open === d.id ? null : d.id)}
                  aria-expanded={open === d.id}
                  aria-label={`Show sections in ${d.file_name}`}
                  className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
                >
                  <ChevronDown className={`size-4 transition ${open === d.id ? "rotate-180" : ""}`} />
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm(`Delete "${d.file_name}"? This removes the file and its text for good.`)) return;
                  setBusyId(d.id);
                  start(async () => {
                    await deleteDocument(d.id);
                    setBusyId(null);
                    router.refresh();
                  });
                }}
                aria-label={`Delete ${d.file_name}`}
                className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger"
              >
                {busyId === d.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              </button>
            </div>
            {open === d.id && (
              <ol className="mt-3 space-y-1 border-l-2 border-primary/20 pl-4 text-small text-muted-foreground">
                {d.chapters!.map((c, i) => (
                  <li key={i} className="truncate">
                    {c.title}
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ul>
  );
}

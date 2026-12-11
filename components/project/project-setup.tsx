"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, FileUp, Loader2, PencilLine } from "lucide-react";
import { extractProjectDetails, startProjectFromUpload, type ExtractedDetails } from "@/app/(app)/project/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { titleFromFileName } from "@/lib/ai/prompts/projectDetails";
import { cn } from "@/lib/utils";
import { ProjectForm } from "./project-form";
import { checkFile, uploadToProject } from "./upload-file";

type Step = "upload" | "read" | "details";
const STEPS: { id: Step; label: string }[] = [
  { id: "upload", label: "Uploading your document" },
  { id: "read", label: "Reading chapters and pages" },
  { id: "details", label: "Finding your title and abstract" },
];

type Phase =
  | { at: "choose"; error?: string }
  | { at: "working"; step: Step; name: string }
  | { at: "review"; details: ExtractedDetails; name: string; pages: number }
  | { at: "manual" };

/**
 * Upload-first project setup: the student drops their thesis, we create the project, read the document, and fill in
 * the title, programme, level and abstract from it. They check the details, then the analysis starts.
 */
export function ProjectSetup({ defaultLevel, defaultDepartment }: { defaultLevel?: string | null; defaultDepartment?: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>({ at: "choose" });
  const [drag, setDrag] = useState(false);
  // Kept across retries, so a failed upload doesn't leave a second empty project behind.
  const [projectId, setProjectId] = useState<string | null>(null);

  async function handle(file: File) {
    const problem = checkFile(file, ["pdf", "docx"]);
    if (problem) return setPhase({ at: "choose", error: problem });

    setPhase({ at: "working", step: "upload", name: file.name });
    let id = projectId;
    if (!id) {
      const created = await startProjectFromUpload(file.name);
      if (!created.ok) return setPhase({ at: "choose", error: created.error });
      id = created.data!.id;
      setProjectId(id);
    }

    const up = await uploadToProject(id, file, "chapters", () => setPhase({ at: "working", step: "read", name: file.name }));
    if (!up.ok) return setPhase({ at: "choose", error: up.error });

    setPhase({ at: "working", step: "details", name: file.name });
    const ex = await extractProjectDetails(id);
    // Reading the details is a convenience: if it fails, the student fills them in on the next screen.
    const details: ExtractedDetails = ex.ok ? ex.data! : { title: titleFromFileName(file.name), department: defaultDepartment ?? null, level: defaultLevel ?? null, abstract: null, found: false };
    setPhase({ at: "review", details, name: file.name, pages: up.pages });
  }

  if (phase.at === "manual") {
    return (
      <Card className="max-w-2xl">
        <CardContent className="space-y-5 pt-5 sm:pt-6">
          {projectId ? (
            <ProjectForm initial={{ id: projectId }} submitLabel="Save and continue" onSaved={() => router.push("/project")} />
          ) : (
            <ProjectForm defaultLevel={defaultLevel} defaultDepartment={defaultDepartment} />
          )}
          <Button variant="ghost" size="sm" onClick={() => setPhase({ at: "choose" })}>
            <FileUp /> Upload my document instead
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (phase.at === "review") {
    const { details } = phase;
    return (
      <Card className="max-w-2xl">
        <CardContent className="space-y-5 pt-5 sm:pt-6">
          <div className="flex items-start gap-3 rounded-lg bg-secondary/60 p-3 text-small">
            <FileText className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-medium">{phase.name}</span> is in: {phase.pages} {phase.pages === 1 ? "page" : "pages"}.{" "}
              {details.found
                ? "We filled in the details below from your document. Check them, fix anything that's off, then continue."
                : "We couldn't find the title page details, so fill them in below."}
            </p>
          </div>
          <ProjectForm
            initial={{ id: projectId!, title: details.title, department: details.department, level: details.level, abstract: details.abstract }}
            submitLabel="Looks right, analyse my project"
            onSaved={() => router.push("/project?analyse=1")}
          />
        </CardContent>
      </Card>
    );
  }

  const working = phase.at === "working";
  const stepIndex = working ? STEPS.findIndex((s) => s.id === phase.step) : -1;

  return (
    <Card className="max-w-2xl">
      <CardContent className="space-y-4 pt-5 sm:pt-6">
        {working ? (
          <div aria-live="polite" className="space-y-4 py-2">
            <p className="font-medium">
              <span className="text-muted-foreground">Setting up from </span>
              {phase.name}
            </p>
            <ol className="space-y-3">
              {STEPS.map((s, i) => (
                <li key={s.id} className={cn("flex items-center gap-3", i > stepIndex && "text-muted-foreground")}>
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full border",
                      i < stepIndex && "border-success bg-success/15 text-success",
                      i === stepIndex && "border-primary text-primary",
                    )}
                  >
                    {i < stepIndex ? <Check className="size-4" /> : i === stepIndex ? <Loader2 className="size-4 animate-spin" /> : <span className="text-xs">{i + 1}</span>}
                  </span>
                  {s.label}
                </li>
              ))}
            </ol>
            <p className="text-small text-muted-foreground">Big theses take up to a minute. Keep this page open.</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                const f = e.dataTransfer.files[0];
                if (f) void handle(f);
              }}
              className={cn(
                "flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-12 text-center transition",
                drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-secondary/40",
              )}
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <FileUp className="size-7" aria-hidden />
              </span>
              <span className="text-body font-semibold">Upload your thesis or project report</span>
              <span className="max-w-sm text-small text-muted-foreground">
                PDF or Word, up to 25 MB. We&apos;ll read it and fill in your title, programme and abstract for you.
              </span>
              <span className="mt-1 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-small font-medium text-primary-foreground">Choose a file</span>
            </button>
            <input
              ref={input}
              type="file"
              className="sr-only"
              accept=".pdf,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void handle(f);
              }}
            />
            {phase.error && <Alert tone="error">{phase.error}</Alert>}
            <p className="text-center text-small text-muted-foreground">
              Only have some chapters? Upload what you have; you can add more later.
            </p>
            <div className="flex justify-center">
              <Button variant="ghost" size="sm" onClick={() => setPhase({ at: "manual" })}>
                <PencilLine /> Or fill in the details yourself
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { registerDocument } from "@/app/(app)/project/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const MAX = 25 * 1024 * 1024;
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

type Phase = { step: "idle" } | { step: "uploading"; name: string } | { step: "parsing"; name: string } | { step: "done"; name: string; pages: number; chapters: number } | { step: "error"; message: string };

export function Uploader({ projectId }: { projectId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"chapters" | "slides" | "other">("chapters");
  const [phase, setPhase] = useState<Phase>({ step: "idle" });
  const [drag, setDrag] = useState(false);
  const busy = phase.step === "uploading" || phase.step === "parsing";

  async function handle(file: File) {
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (!TYPES[ext]) return setPhase({ step: "error", message: "Use a PDF, Word (.docx) or PowerPoint (.pptx) file." });
    if (file.size > MAX) return setPhase({ step: "error", message: "That file is over 25 MB. Compress images or split it, then try again." });

    setPhase({ step: "uploading", name: file.name });
    const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from("documents").upload(path, file, { contentType: TYPES[ext], upsert: false });
    if (error) return setPhase({ step: "error", message: "Upload failed. Check your connection and try again." });

    setPhase({ step: "parsing", name: file.name });
    const res = await registerDocument({ projectId, storagePath: path, fileName: file.name.slice(0, 200), kind: ext === "pptx" ? "slides" : kind });
    if (!res.ok) return setPhase({ step: "error", message: res.error });
    setPhase({ step: "done", name: file.name, pages: res.data!.pages, chapters: res.data!.chapters });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1.5 sm:w-56">
          <label htmlFor="doc-kind" className="text-small font-medium">
            What are you uploading?
          </label>
          <NativeSelect id="doc-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} disabled={busy}>
            <option value="chapters">Chapters / full report</option>
            <option value="slides">Presentation slides (PDF)</option>
            <option value="other">Other (questionnaire, appendix)</option>
          </NativeSelect>
        </div>
        <p className="text-xs text-muted-foreground sm:pb-3">PowerPoint files are always treated as slides.</p>
      </div>

      <button
        type="button"
        disabled={busy}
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
          "flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition",
          drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-secondary/40",
          busy && "cursor-wait opacity-80",
        )}
      >
        {busy ? <Loader2 className="size-7 animate-spin text-primary" aria-hidden /> : <FileUp className="size-7 text-primary" aria-hidden />}
        <span className="font-medium">
          {phase.step === "uploading" ? `Uploading ${phase.name}…` : phase.step === "parsing" ? `Reading ${phase.name}…` : "Tap to choose a file, or drop it here"}
        </span>
        <span className="text-small text-muted-foreground">
          {phase.step === "parsing" ? "Finding your chapters and pages. Big theses take a few seconds." : "PDF, Word or PowerPoint · up to 25 MB"}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        className="sr-only"
        accept=".pdf,.docx,.pptx"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handle(f);
        }}
      />

      <div aria-live="polite">
        {phase.step === "error" && <Alert tone="error">{phase.message}</Alert>}
        {phase.step === "done" && (
          <Alert tone="success">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="sr-only" />
              {phase.name}: {phase.pages} {phase.pages === 1 ? "page" : "pages"}, {phase.chapters} {phase.chapters === 1 ? "section" : "sections"} found.
            </span>
          </Alert>
        )}
      </div>
      {phase.step === "error" && (
        <Button variant="ghost" size="sm" onClick={() => setPhase({ step: "idle" })}>
          Try another file
        </Button>
      )}
    </div>
  );
}

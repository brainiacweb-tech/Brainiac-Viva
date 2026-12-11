"use client";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpenCheck, GraduationCap, Loader2, MessagesSquare, Presentation, School } from "lucide-react";
import { completeOnboarding, type OnboardingState } from "@/app/onboarding/actions";
import { Logo } from "@/components/brand/logo";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";
import type { Institution } from "@/lib/types/db";
import { useReducedMotionSafe } from "@/lib/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";

type Role = "student" | "lecturer";
const LEVELS = ["BSc", "HND", "MSc", "MPhil", "Other"] as const;

export function OnboardingFlow({ name, institutions, next }: { name: string; avatar: string | null; institutions: Institution[]; next: string }) {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role | null>(null);
  const [institutionId, setInstitutionId] = useState("");
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(completeOnboarding, undefined);
  const reduce = useReducedMotionSafe();

  const slide = reduce
    ? {}
    : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.25 } };

  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col px-5 py-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="flex items-center justify-between">
          <Logo href="/onboarding" />
          <ol className="flex gap-1.5" aria-label={`Step ${step + 1} of 3`}>
            {[0, 1, 2].map((i) => (
              <li key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-6 bg-primary" : i < step ? "w-3 bg-primary/50" : "w-3 bg-border")} />
            ))}
          </ol>
        </div>

        <form action={formAction} className="flex flex-1 flex-col pt-10">
          <input type="hidden" name="role" value={role ?? ""} />
          <input type="hidden" name="next" value={next} />
          <AnimatePresence mode="wait" initial={false}>
            {step === 0 && (
              <motion.section key="s0" {...slide} className="flex flex-1 flex-col">
                <div className="flex -space-x-3" aria-hidden>
                  {DEFAULT_PANEL.map((p) => (
                    <div key={p.id} className="size-14 rounded-full border-2 border-background p-[3px] shadow" style={{ background: p.ringVar }}>
                      <div className="size-full overflow-hidden rounded-full bg-card">
                        <PanelistAvatar id={p.id} />
                      </div>
                    </div>
                  ))}
                </div>
                <h1 className="mt-6 text-[1.9rem] font-semibold leading-tight">Akwaaba, {name}.</h1>
                <p className="mt-3 text-muted-foreground">Here&apos;s how Brainiac Viva gets you defense-ready:</p>
                <ul className="mt-6 space-y-4">
                  {[
                    { icon: BookOpenCheck, t: "Coach Me", d: "Pitches, a slide script and likely questions, all from your own document." },
                    { icon: MessagesSquare, t: "Mock Defense", d: "Three AI lecturers question you, by voice or text." },
                    { icon: Presentation, t: "Verdict", d: "An honest score, your weak spots, and better answers." },
                  ].map((x) => (
                    <li key={x.t} className="flex gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <x.icon className="size-5" aria-hidden />
                      </span>
                      <div>
                        <p className="font-medium">{x.t}</p>
                        <p className="text-small text-muted-foreground">{x.d}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-10">
                  <Button type="button" className="w-full" size="lg" onClick={() => setStep(1)}>
                    Let&apos;s go <ArrowRight />
                  </Button>
                </div>
              </motion.section>
            )}

            {step === 1 && (
              <motion.section key="s1" {...slide} className="flex flex-1 flex-col">
                <h1 className="text-[1.75rem] font-semibold leading-tight">Which best describes you?</h1>
                <p className="mt-2 text-muted-foreground">You can&apos;t switch this yourself later, so pick carefully.</p>
                <div role="radiogroup" aria-label="Your role" className="mt-8 grid gap-3">
                  {(
                    [
                      { v: "student", icon: GraduationCap, t: "I'm a student", d: "Preparing for my project defense (alone or in a group)." },
                      { v: "lecturer", icon: School, t: "I'm a lecturer or supervisor", d: "Set up Defense Rooms, track readiness, grade with AI help. We verify lecturer accounts first." },
                    ] as const
                  ).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      role="radio"
                      aria-checked={role === o.v}
                      onClick={() => setRole(o.v)}
                      className={cn(
                        "flex gap-4 rounded-xl border-2 bg-card p-5 text-left transition",
                        role === o.v ? "border-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_12%,transparent)]" : "border-border hover:border-primary/40",
                      )}
                    >
                      <o.icon className={cn("mt-0.5 size-6 shrink-0", role === o.v ? "text-primary" : "text-muted-foreground")} aria-hidden />
                      <span>
                        <span className="block font-semibold">{o.t}</span>
                        <span className="mt-1 block text-small text-muted-foreground">{o.d}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-auto flex gap-3 pt-10">
                  <Button type="button" variant="outline" size="icon" onClick={() => setStep(0)} aria-label="Back">
                    <ArrowLeft />
                  </Button>
                  <Button type="button" className="flex-1" size="lg" disabled={!role} onClick={() => setStep(2)}>
                    Continue <ArrowRight />
                  </Button>
                </div>
              </motion.section>
            )}

            {step === 2 && (
              <motion.section key="s2" {...slide} className="flex flex-1 flex-col">
                <h1 className="text-[1.75rem] font-semibold leading-tight">Where do you {role === "lecturer" ? "teach" : "study"}?</h1>
                <p className="mt-2 text-muted-foreground">This helps the panel match your department&apos;s style.</p>
                <div className="mt-8 space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="institutionId">Institution</Label>
                    <select
                      id="institutionId"
                      name="institutionId"
                      value={institutionId}
                      onChange={(e) => setInstitutionId(e.target.value)}
                      className="h-11 w-full rounded-lg border border-input bg-card px-3 text-body"
                    >
                      <option value="">Choose…</option>
                      {institutions.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                      <option value="other">My institution isn&apos;t listed</option>
                    </select>
                  </div>
                  {(institutionId === "other" || institutions.length === 0) && (
                    <div className="space-y-2">
                      <Label htmlFor="institutionOther">Institution name</Label>
                      <Input id="institutionOther" name="institutionOther" maxLength={120} required placeholder="e.g. University of Cape Coast" />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input id="department" name="department" required minLength={2} maxLength={120} placeholder="e.g. Computer Science" autoComplete="organization-title" />
                  </div>
                  {role === "student" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="programme">Programme</Label>
                        <Input id="programme" name="programme" maxLength={120} placeholder="e.g. BSc Information Technology" />
                      </div>
                      <fieldset className="space-y-2">
                        <legend className="text-small font-medium">Level</legend>
                        <div className="flex flex-wrap gap-2">
                          {LEVELS.map((l) => (
                            <label key={l} className="cursor-pointer">
                              <input type="radio" name="level" value={l} className="peer sr-only" defaultChecked={l === "BSc"} />
                              <span className="inline-flex h-11 min-w-16 items-center justify-center rounded-lg border bg-card px-4 text-small font-medium transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-ring">
                                {l}
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </>
                  )}
                </div>
                {state?.error && (
                  <p role="alert" className="mt-5 text-small text-danger">
                    {state.error}
                  </p>
                )}
                <div className="mt-auto flex gap-3 pt-10">
                  <Button type="button" variant="outline" size="icon" onClick={() => setStep(1)} aria-label="Back">
                    <ArrowLeft />
                  </Button>
                  <Button type="submit" className="flex-1" size="lg" disabled={pending}>
                    {pending ? <Loader2 className="animate-spin" /> : null}
                    {role === "lecturer" ? "Request lecturer access" : "Finish"}
                  </Button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </form>
      </div>
    </main>
  );
}

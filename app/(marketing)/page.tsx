import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardList,
  FileUp,
  GraduationCap,
  LineChart,
  ListChecks,
  MessagesSquare,
  Mic,
  PlayCircle,
  Presentation,
  ShieldCheck,
  Users,
} from "lucide-react";
import { HeroDemo } from "@/components/landing/hero-demo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: FileUp, title: "Upload your project", body: "Chapters as PDF or Word, slides as PowerPoint. We read it and map out your problem, methods and findings." },
  { icon: BookOpenCheck, title: "Get coached", body: "Pitches, a slide-by-slide script, 15–25 likely questions with answers grounded in your own document, and a fix-list." },
  { icon: MessagesSquare, title: "Face the panel", body: "Three AI lecturers question you, one at a time, by voice or text. Then you get an honest verdict and a plan." },
];

const STUDENT_FEATURES = [
  { icon: Mic, title: "Voice mock defense", body: "Answer out loud. Each panelist has a different voice, and every word is captioned." },
  { icon: ListChecks, title: "Questions that matter", body: "Methodology, relevance, technical depth, literature, findings, limitations — grouped and explained." },
  { icon: Presentation, title: "Slide plan & review", body: "What goes on each slide, what to say, and how long — sized to your department's time limit." },
  { icon: LineChart, title: "Readiness meter", body: "Track scores over time and retry your weak spots with one tap." },
  { icon: Users, title: "Group mode", body: "Share one project, see team readiness, and agree on who answers what." },
  { icon: ShieldCheck, title: "Private by default", body: "Your documents are private to you and your group. Delete anytime." },
];

const LECTURER_FEATURES = [
  { icon: ClipboardList, title: "Defense Rooms", body: "Create a room for your cohort, share a join code, set the rubric, time limit and focus areas." },
  { icon: GraduationCap, title: "Cohort readiness", body: "See who is ready and who needs help — only for students who choose to share." },
  { icon: MessagesSquare, title: "Live Grading Mode", body: "Suggested questions on screen, quick notes per criterion, and a draft score you edit. You make the final call." },
];

const FAQ = [
  {
    q: "Is this going to write my project for me?",
    a: "No. Brainiac Viva helps you understand and explain your own work. It never writes chapters. Model answers are built only from what is already in your document, and if something is missing, it tells you what to add.",
  },
  {
    q: "Does it guarantee a grade?",
    a: "No. It is a practice tool. Real panels differ, and your lecturers make the final decision. What it does is make sure the first time you hear a hard question isn't in the defense room.",
  },
  {
    q: "Do I need a university email?",
    a: "No. Continue with any Google account — personal Gmail or your school account.",
  },
  {
    q: "Who can see my documents?",
    a: "Only you and the group members you invite. Lecturers never see your documents; they only see scores if you switch on sharing for their Defense Room. You can delete everything at any time.",
  },
  {
    q: "Will it work on my phone and data bundle?",
    a: "Yes. It's built mobile-first for mid-range Android phones, keeps pages light, and can be installed to your home screen. Voice is optional — you can always type.",
  },
  {
    q: "Is it only for KNUST or only for computing projects?",
    a: "Neither. It started with KNUST students in mind, but works for any university, and the panel adapts to system builds, surveys, qualitative studies, engineering, health and more.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="hall-bg relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:pb-28">
          <div>
            <Badge variant="accent" className="mb-5">For final-year students and their supervisors</Badge>
            <h1 className="text-display font-semibold">
              Rehearse your defense <span className="text-primary">before the panel does.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-muted-foreground">
              Upload your project. Get coached on what to say. Then face a panel of three AI lecturers who ask the
              questions your real panel will — one at a time, out loud if you like — and tell you honestly how you did.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/login">
                  Start preparing <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/demo">
                  <PlayCircle /> Try the demo — no sign-in
                </Link>
              </Button>
            </div>
            <p className="mt-6 text-small text-muted-foreground">
              Chale, breathe. You know this project better than anyone. Let&apos;s make sure you can show it.
            </p>
          </div>
          <HeroDemo />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-t bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-semibold">How it works</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Three steps. Start the week before, or the night before — no judgement.</p>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-xl border bg-card p-6">
                <span className="absolute right-5 top-4 font-display text-4xl font-semibold text-primary/10" aria-hidden>
                  {i + 1}
                </span>
                <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-title font-semibold">{s.title}</h3>
                <p className="mt-2 text-small leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Students */}
      <section id="students" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="text-small font-semibold uppercase tracking-wider text-primary">For students</p>
          <h2 className="mt-2 text-[clamp(1.6rem,3.5vw,2.25rem)] font-semibold">Walk in already knowing the questions.</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {STUDENT_FEATURES.map((f) => (
              <div key={f.title} className="flex gap-4">
                <f.icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="text-body font-semibold">{f.title}</h3>
                  <p className="mt-1 text-small leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lecturers */}
      <section id="lecturers" className="scroll-mt-20 bg-maroon text-ivory">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-small font-semibold uppercase tracking-wider text-saffron">For lecturers & supervisors</p>
            <h2 className="mt-2 text-[clamp(1.6rem,3.5vw,2.25rem)] font-semibold">Better-prepared students. Fairer, faster grading.</h2>
            <p className="mt-4 leading-relaxed text-ivory/80">
              Set up a Defense Room for your cohort, see who&apos;s ready, and use AI help during real defenses — with
              you in charge of every final decision.
            </p>
            <Button asChild variant="accent" size="lg" className="mt-8">
              <Link href="/login">Set up a Defense Room</Link>
            </Button>
          </div>
          <div className="grid gap-4">
            {LECTURER_FEATURES.map((f) => (
              <div key={f.title} className="flex gap-4 rounded-xl border border-ivory/15 bg-ivory/5 p-5">
                <f.icon className="mt-0.5 size-5 shrink-0 text-saffron" aria-hidden />
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-1 text-small leading-relaxed text-ivory/75">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-semibold">Questions you might have</h2>
          <div className="mt-8 divide-y rounded-xl border bg-card">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-1 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium">
                  {f.q}
                  <span className="text-xl text-muted-foreground transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="pb-5 text-small leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="hall-bg border-t">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
          <h2 className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-semibold">Your panel is ready when you are.</h2>
          <p className="mt-3 text-muted-foreground">Sign in with Google, upload a chapter, and take your first mock defense in minutes.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/login">Continue with Google</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/demo">Try the demo</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

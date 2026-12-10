import type { Metadata } from "next";
import Link from "next/link";
import {
  AudioLines,
  BarChart3,
  BookOpenCheck,
  ClipboardCheck,
  DoorOpen,
  FileUp,
  FolderPlus,
  Gavel,
  GraduationCap,
  KeyRound,
  ListChecks,
  LogIn,
  MessageSquareQuote,
  Mic,
  NotebookPen,
  PlayCircle,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { GuideSection, GuideStep, GuideTip } from "@/components/guide/guide";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How to use Brainiac Viva",
  description: "Step-by-step guide for students preparing their project defense, and for lecturers and supervisors running Defense Rooms.",
};

export default function GuidePage() {
  return (
    <div className="hall-bg">
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25">
            <BookOpenCheck className="size-7" aria-hidden />
          </span>
          <div>
            <h1 className="text-[clamp(1.75rem,4vw,2.25rem)] font-semibold leading-tight">How to use Brainiac Viva</h1>
            <p className="mt-1.5 text-small text-muted-foreground">A step-by-step guide for students and lecturers.</p>
          </div>
        </header>

        <nav aria-label="Jump to a guide" className="mt-8 grid gap-3 sm:grid-cols-2">
          <a href="#students" className="flex items-center gap-3 rounded-xl border bg-card p-4 transition hover:border-accent">
            <GraduationCap className="size-6 text-accent" aria-hidden />
            <span>
              <span className="block font-semibold">I&apos;m a student</span>
              <span className="text-small text-muted-foreground">Prepare and rehearse your defense</span>
            </span>
          </a>
          <a href="#lecturers" className="flex items-center gap-3 rounded-xl border bg-card p-4 transition hover:border-accent">
            <Gavel className="size-6 text-accent" aria-hidden />
            <span>
              <span className="block font-semibold">I&apos;m a lecturer or supervisor</span>
              <span className="text-small text-muted-foreground">Run Defense Rooms and grade</span>
            </span>
          </a>
        </nav>

        <div className="mt-14 space-y-16">
          {/* ------------------------------------------------------------------ STUDENTS */}
          <GuideSection
            id="students"
            icon={GraduationCap}
            eyebrow="For students"
            title="From upload to a confident defense"
            intro="Do the steps in order the first time. After that, the loop is simple: defend, read the verdict, fix your weak spots, defend again."
          >
            <GuideStep n={1} icon={LogIn} title="Sign in and set up your account">
              <ol>
                <li>
                  Tap <b>Continue with Google</b>. Any Google account works, personal Gmail or school account.
                </li>
                <li>
                  On the setup screens, choose <b>Student</b>, then pick your university and enter your programme and level.
                </li>
              </ol>
            </GuideStep>

            <GuideStep n={2} icon={FolderPlus} title="Create your project">
              <p>
                Go to <b>Project</b> and fill in the <b>Project title</b>, <b>Programme / department</b>, <b>Level</b> (BSc, HND, MSc or MPhil) and your{" "}
                <b>Defense date</b> if you know it. You can also paste your abstract.
              </p>
            </GuideStep>

            <GuideStep n={3} icon={FileUp} title="Upload your documents">
              <ul>
                <li>
                  <b>Chapters / full report</b>: PDF or Word (.docx). This is what the panel questions you on, so upload all your chapters.
                </li>
                <li>
                  <b>Presentation slides</b>: PowerPoint (.pptx) or PDF. Optional, but it unlocks Slide review.
                </li>
                <li>
                  <b>Other</b>: questionnaires or appendices.
                </li>
              </ul>
              <p>Each file can be up to 25 MB. Wait for it to finish reading the file before moving on.</p>
              <GuideTip>Your documents are private to you and your group. Lecturers never see them, and you can delete them anytime.</GuideTip>
            </GuideStep>

            <GuideStep n={4} icon={ScanSearch} title="Run the Project Analysis">
              <p>
                On the Project page, run the <b>Project Analysis</b>. It summarises your research problem, objectives, methodology and findings, and lists the{" "}
                <b>weak spots the panel will find</b>. Check it carefully: if something is wrong, your documents are probably missing that detail.
              </p>
            </GuideStep>

            <GuideStep n={5} icon={Sparkles} title="Prepare with Coach Me">
              <p>
                Open <b>Coach</b>. Each tab is built from your own documents and can be regenerated:
              </p>
              <ul>
                <li>
                  <b>Pitch</b>: a 30-second and a 2-minute pitch. Tap <b>Practice saying it</b> to record yourself and get feedback on pace and filler words.
                </li>
                <li>
                  <b>Slide plan</b>: what goes on each slide, what to say, and how long to spend on it.
                </li>
                <li>
                  <b>Questions</b>: 15 to 25 likely questions, why the panel asks each one, and a model answer that quotes your chapters.
                </li>
                <li>
                  <b>Fix list</b>: weaknesses to fix before the defense, in priority order. Tick them off as you go.
                </li>
                <li>
                  <b>Slide review</b>: feedback on each slide, if you uploaded slides.
                </li>
                <li>
                  <b>Glossary</b>: key terms from your project that you must be able to define.
                </li>
              </ul>
              <GuideTip>The coach helps you understand and explain your own work. It won&apos;t write your chapters for you.</GuideTip>
            </GuideStep>

            <GuideStep n={6} icon={Gavel} title="Set up a mock defense">
              <p>
                Open <b>Defend</b> and choose:
              </p>
              <ul>
                <li>
                  <b>Panel strictness</b>: Gentle, Standard or Hard Prof.
                </li>
                <li>
                  <b>Length</b>: Quick (5 questions), Full (10) or Marathon (15).
                </li>
                <li>
                  <b>How will you answer?</b> Type, or Voice to speak like the real thing.
                </li>
                <li>
                  Whether to start with <b>Present your project in 3 minutes</b>.
                </li>
              </ul>
            </GuideStep>

            <GuideStep n={7} icon={Mic} title="Face the panel">
              <ul>
                <li>The panelist asking the question lights up, and the question appears as captions (and is read aloud if voice is on).</li>
                <li>Type your answer, or hold the microphone button and speak. Watch the answer timer and the session clock.</li>
                <li>
                  <b>Repeat</b> plays the question again. <b>I don&apos;t know</b> is better than bluffing: it counts, and the verdict shows you a better
                  answer. <b>Pause</b> stops the clock.
                </li>
                <li>
                  Tap <b>End &amp; get verdict</b> when you&apos;re done, or the panel ends it after the last question.
                </li>
              </ul>
              <GuideTip>Voice answers need Chrome or Edge, and a quiet place. On slow data, choose Type.</GuideTip>
            </GuideStep>

            <GuideStep n={8} icon={Trophy} title="Read your verdict">
              <p>
                You get a score out of 100, a grade, a radar chart of six criteria, your strengths and weaknesses, the <b>3 questions that would sink you</b>{" "}
                with better answers, and every answer with its score and an improved version.
              </p>
              <ul>
                <li>
                  <b>Retry weak spots</b> starts a new defense that focuses only on your weakest areas.
                </li>
                <li>
                  <b>Share score</b> makes an image with only your score and grade, never your project content.
                </li>
              </ul>
            </GuideStep>

            <GuideStep n={9} icon={BarChart3} title="Track your progress">
              <p>
                <b>Progress</b> shows your scores over time, each criterion&apos;s trend, and your <b>Readiness</b> meter, which combines recent scores, how
                many question areas you&apos;ve covered and the fixes you&apos;ve done. Open any past session to replay the transcript.
              </p>
            </GuideStep>

            <GuideStep n={10} icon={UsersRound} title="Defend as a group (optional)">
              <ol>
                <li>
                  On the Project page, create an invite and tap <b>Copy link</b>. Send it to your group members. Links work for 14 days.
                </li>
                <li>Everyone shares the project, but each member has their own sessions and scores.</li>
                <li>
                  <b>Who answers what</b> suggests which member should own each question area, based on scores. Anyone can reassign.
                </li>
                <li>In a team defense, the panel addresses questions to members by name, in turn.</li>
              </ol>
            </GuideStep>

            <GuideStep n={11} icon={DoorOpen} title="Join your lecturer's Defense Room (optional)">
              <ol>
                <li>Get the join code or link from your lecturer, and enter the code on your Project page.</li>
                <li>
                  Choose what the room can see: <b>Share my scores and readiness</b> and <b>Share my transcripts</b>. Transcripts are off unless you turn
                  them on, and you can change both anytime.
                </li>
              </ol>
            </GuideStep>

            <GuideStep n={12} icon={AudioLines} title="Make the panel sound natural">
              <p>
                In <b>Settings</b>, turn panel voices on or off. For natural, human-sounding judges, tap <b>Download HD voices</b> (about 92 MB, once per
                device, best on Wi-Fi). It&apos;s free and runs on your device.
              </p>
            </GuideStep>
          </GuideSection>

          {/* ----------------------------------------------------------------- LECTURERS */}
          <GuideSection
            id="lecturers"
            icon={Gavel}
            eyebrow="For lecturers and supervisors"
            title="Run Defense Rooms and grade with AI help"
            intro="Set up a room once per cohort. Students practise against your rubric and questions, and you see who is ready, without ever opening their documents."
          >
            <GuideStep n={1} icon={UserCheck} title="Sign in and get approved">
              <ol>
                <li>
                  Tap <b>Continue with Google</b> and choose <b>Lecturer</b> on the setup screens.
                </li>
                <li>
                  You&apos;ll see <b>We&apos;re verifying your lecturer account</b>. An administrator reviews and approves your account.
                  Once approved, <b>Rooms</b> appears in your menu.
                </li>
              </ol>
            </GuideStep>

            <GuideStep n={2} icon={FolderPlus} title="Create a Defense Room">
              <p>
                Go to <b>Rooms</b> and tap <b>New room</b>. Give it a name your cohort will recognise, for example &ldquo;BIT 400 &ndash; 2027
                Defenses&rdquo;.
              </p>
            </GuideStep>

            <GuideStep n={3} icon={KeyRound} title="Share the join code">
              <p>
                Each room has a join code and a shareable link. Post either in your class group. Students enter the code on their Project page. Until
                someone joins, the room says <b>No students yet</b>.
              </p>
            </GuideStep>

            <GuideStep n={4} icon={ListChecks} title="Set the rules: settings, rubric and panel">
              <ul>
                <li>
                  <b>Presentation time limit</b>, <b>Panel strictness</b> (or let the student choose) and <b>Focus areas</b> the panel should lean on.
                </li>
                <li>
                  <b>Rubric</b>: edit the criteria and their weights, or add a new criterion. Verdicts and Live Grading use it.
                </li>
                <li>
                  <b>Panel</b>: rename the panelists, change their focus, or <b>add a 4th external examiner</b>.
                </li>
              </ul>
            </GuideStep>

            <GuideStep n={5} icon={MessageSquareQuote} title="Build your question bank">
              <p>
                Add your department&apos;s standard questions, each with an area such as Methodology or Literature. The AI panel mixes them into
                students&apos; mock defenses in your room.
              </p>
            </GuideStep>

            <GuideStep n={6} icon={Users} title="Watch the cohort dashboard">
              <p>
                The students table shows each student or group&apos;s <b>Readiness</b>, last score, weakest area and number of sessions. Search, sort, and use{" "}
                <b>Export CSV</b> for your records.
              </p>
              <GuideTip>You only see what each student chose to share. Transcripts stay hidden unless the student turns sharing on.</GuideTip>
            </GuideStep>

            <GuideStep n={7} icon={NotebookPen} title="Supervise: fix list and comments">
              <p>
                Open a student from the table to see their fix-list progress, and leave <b>Supervisor comments</b>. The student sees them on their Project
                page.
              </p>
            </GuideStep>

            <GuideStep n={8} icon={ClipboardCheck} title="Grade a real defense with Live Grading">
              <ol>
                <li>
                  During the actual defense, open your room and tap <b>Live grade</b> next to the student (or <b>Live grading</b> on their page).
                </li>
                <li>
                  You get the project in brief, its <b>possible weak spots</b>, and AI-suggested questions. Tap <b>Mark as asked</b> as you use them.
                </li>
                <li>
                  Type quick <b>notes per criterion</b> as the student answers. They save automatically.
                </li>
                <li>
                  At the end, generate a <b>draft grade</b> with written feedback. Edit anything, then save.
                </li>
              </ol>
              <GuideTip>The draft is only a suggestion. You make the final decision on every grade.</GuideTip>
            </GuideStep>
          </GuideSection>

          {/* ------------------------------------------------------------------- PRIVACY */}
          <section aria-labelledby="privacy-title" className="rounded-xl border bg-card p-5">
            <h2 id="privacy-title" className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="size-5 text-success" aria-hidden /> Good to know
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-small text-muted-foreground">
              <li>Brainiac Viva is a practice tool. It doesn&apos;t guarantee grades, and the AI can be wrong. Always check against your own work.</li>
              <li>The free plan includes 1 full mock defense with verdict, plus all coaching. Daily AI limits keep the service fair for everyone.</li>
              <li>You can export your data or delete your account and every document from Settings.</li>
              <li>
                Questions or problems? See the <Link href="/privacy" className="font-medium text-foreground underline underline-offset-4">Privacy</Link> and{" "}
                <Link href="/terms" className="font-medium text-foreground underline underline-offset-4">Terms</Link> pages.
              </li>
            </ul>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/login">
                <Target /> Get started
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/demo">
                <PlayCircle /> Try the demo first
              </Link>
            </Button>
          </div>
        </div>
      </article>
    </div>
  );
}

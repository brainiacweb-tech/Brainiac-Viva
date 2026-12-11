<div align="center">

<img src="public/brand/logo-icon-1024.png" alt="Brainiac Viva logo" width="112">

# Brainiac Viva

### Rehearse your defense before the panel does.

#### An AI mock viva for final-year students, and a grading assistant for the lecturers who examine them

[![Live app](https://img.shields.io/badge/live-brainiac--viva.vercel.app-6E1630?style=for-the-badge&logo=vercel&logoColor=white)](https://brainiac-viva.vercel.app)
[![Try the demo](https://img.shields.io/badge/try_the_demo-no_sign--in-F2A900?style=for-the-badge&logoColor=black)](https://brainiac-viva.vercel.app/demo)
[![Watch the video](https://img.shields.io/badge/watch_the_video-1:43-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/HSilEtC4kYI)

![Next.js](https://img.shields.io/badge/Next.js-15-111111?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS-3ECF8E?logo=supabase&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude_Opus_%26_Sonnet_5.5-D97757?logo=anthropic&logoColor=white)
![Built with Claude Code](https://img.shields.io/badge/built_with-Claude_Code-D97757?logo=anthropic&logoColor=white)
<br>
![PWA](https://img.shields.io/badge/PWA-installable-6E1630)
![Mobile first](https://img.shields.io/badge/mobile--first-360px_up-6E1630)
![Row Level Security](https://img.shields.io/badge/RLS-every_table-3ECF8E)
[![CI](https://github.com/brainiacweb-tech/Brainiac-Viva/actions/workflows/ci.yml/badge.svg)](https://github.com/brainiacweb-tech/Brainiac-Viva/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/tests-25_unit_%2B_E2E-2E7D32)
![Voices](https://img.shields.io/badge/HD_voices-free_%26_on--device-F2A900)
[![License: MIT](https://img.shields.io/badge/license-MIT-6E1630)](LICENSE)

**[Live app](https://brainiac-viva.vercel.app)** ·
**[Demo](https://brainiac-viva.vercel.app/demo)** ·
**[Video](https://youtu.be/HSilEtC4kYI)** ·
**[User guide](https://brainiac-viva.vercel.app/guide)** ·
**[How it works](#how-it-works)** ·
**[Built with Claude](#built-with-claude)** ·
**[Architecture](#architecture)** ·
**[Run it locally](#run-it-locally)** ·
**[Security](#security-and-privacy)**

</div>

<br>

<div align="center">
<img src="docs/screenshots/landing-desktop.png" alt="The Brainiac Viva landing page, with a live mini defense: Dr. Mensah asks how the student arrived at their sample size" width="880">
</div>

<br>

> [!TIP]
> **Judges and first-time visitors:** watch the **[1:43 video](https://youtu.be/HSilEtC4kYI)**, then open the **[guest demo](https://brainiac-viva.vercel.app/demo)**.
> No account, no upload. You face the three-lecturer panel on a sample project and get a full verdict in about five minutes.

---

## Contents

- [Brainiac Viva in plain words](#brainiac-viva-in-plain-words) &larr; start here
- [See it in action](#see-it-in-action)
- [What it does](#what-it-does)
  - [For students](#for-students)
  - [For lecturers and supervisors](#for-lecturers-and-supervisors)
  - [For admins](#for-admins)
- [How it works](#how-it-works)
- [Built with Claude](#built-with-claude)
- [Architecture](#architecture)
- [The AI engines](#the-ai-engines)
- [Cost per session](#cost-per-session)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [Security and privacy](#security-and-privacy)
- [Run it locally](#run-it-locally)
- [Deploy](#deploy)
- [Testing](#testing)
- [Design principles](#design-principles)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Brainiac Viva in plain words

*No technical knowledge needed for this part.*

### Meet Ama

Ama is a final-year BSc student. In three weeks she defends her project in front of a panel of lecturers. She knows her
work, but she has never been questioned on it out loud, by people whose job is to find the weak spots.

She has four problems:

1. **She can't guess the questions.** Her panel will ask about sampling, validity, "so what?" and her code. She doesn't
   know which, or how hard.
2. **Nobody will practise with her.** Her supervisor is busy and her friends are defending too.
3. **She freezes under pressure.** Reading her notes is easy. Answering a follow-up while three people watch is not.
4. **She can't tell if she's ready.** There is no score, no feedback, only the real day.

**Brainiac Viva is the rehearsal room she doesn't have.**

### What's inside

| Part | It works like... | What it does for Ama |
|---|---|---|
| **Project Analysis** | an examiner reading her thesis the night before | Reads her chapters and slides, then lists her problem, methods, findings and the weaknesses a panel will spot |
| **Coach Me** | a patient supervisor | Writes her 30-second and 2-minute pitch, a slide-by-slide script, 15 to 25 likely questions with answers taken from *her own* document, a fix-before-defense list and a glossary drill |
| **Mock Defense** | the real panel, on her phone | Three AI lecturers question her one at a time, out loud if she likes, and push back on vague answers |
| **The Verdict** | an honest external examiner | A score out of 100, a grade, six criteria on a radar chart, the three questions that would sink her and better answers to each |
| **Progress** | a training log | Her scores over time and a readiness meter, plus a one-tap "retry my weak spots" defense |

### Meet the panel

| Panelist | Role | Asks about |
|---|---|---|
| **Dr. Mensah** | The Methodologist | Sampling, validity, how the data was analysed |
| **Prof. Owusu** | The Big Picture | Relevance, contribution, "so what?", the Ghana and Africa context |
| **Dr. Asante** | The Technical Examiner | System design, tools, architecture and security, adapted for non-technical projects |

Lecturers can rename the panel, change their focus, and add a fourth external examiner.

> [!IMPORTANT]
> **Brainiac Viva is a practice tool.** Its score comes from AI examiners and does not predict or guarantee a real grade.
> It helps students understand and explain their own work. It never writes chapters for them.

### Is my work safe?

Yes. Documents are private to the student and their group, and can be deleted at any time. Lecturers and admins
never see them. Share cards show only the score, never the project.

---

## See it in action

<div align="center">
<a href="https://youtu.be/HSilEtC4kYI"><img src="https://img.youtube.com/vi/HSilEtC4kYI/maxresdefault.jpg" alt="Watch the Brainiac Viva demo video on YouTube" width="720"></a>
<br><sub><b>Watch the demo (1:43):</b> upload, analysis, coaching, a real mock defense with the panel's voices, the verdict and the lecturer's room</sub>
</div>

<br>

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/defense-phone.png" alt="The defense room on a phone: three panelist cards, Dr. Mensah's question, an answer box with a mic button and a timer" width="250"><br><sub><b>The defense room</b><br>one question at a time, typed or spoken</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/verdict-phone.png" alt="The verdict on a phone: 78 out of 100, Grade A, a one-line verdict and a radar chart of six criteria" width="250"><br><sub><b>The verdict</b><br>score, grade and six criteria</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/landing-phone.png" alt="The landing page on a phone" width="250"><br><sub><b>Built for phones</b><br>fast on mid-range Android and mobile data</sub></td>
  </tr>
</table>

<div align="center">
<img src="docs/screenshots/demo-desktop.png" alt="The guest demo page: the sample project summarised in five lines, the three panelists and the HD voices download" width="880">
<br><sub>The guest demo: a sample project, the panel, and free on-device HD voices</sub>
</div>

---

## What it does

### For students

| Feature | Details |
|---|---|
| **Upload-first setup** | Drop in the thesis (PDF or Word). Claude reads the title page and abstract, fills in the title, programme, level and abstract (copied word for word, never written), the student checks them, and the analysis starts on its own. |
| **My Project** | Title, programme, level (BSc, HND, MSc, MPhil), defense date and group members. Upload more chapters and slides as PDF, Word or PowerPoint (up to 25 MB each). |
| **Project Analysis** | A five-line summary, research problem, objectives, methodology, findings and detected weaknesses. Adapts to the discipline: system build, survey, qualitative, engineering, health and more. |
| **Coach Me** | Pitches with "Practice saying it" (pace and filler-word feedback), a timed slide plan with speaker script, a grouped question bank with grounded model answers and page references, a fix-before-defense checklist, per-slide review and a glossary drill. |
| **Mock Defense** | Gentle, Standard or Hard Prof. Quick (5), Full (10) or Marathon (15) questions. Type or voice. Optional 3-minute presentation first. Streaming questions, per-answer timer, Repeat, I don't know, Pause, End and get verdict. Hard Prof may interrupt. |
| **Verdict** | Score and grade, a one-line verdict, a six-criterion radar (Methodology, Relevance, Technical depth, Clarity, Confidence, Handling pressure), strengths, weaknesses, the three killer questions and a per-answer breakdown with improved answers. Confetti from 80 up. |
| **Share card** | An image card that says "I scored 78 on Brainiac Viva". It never includes project content. |
| **Progress** | Score over time, criterion trends, replayable transcripts, a readiness meter and **Retry weak spots**. |
| **Group Mode** | One shared project, separate scores per member, team readiness, an AI suggestion of who should own which question area, and team defenses that address members by name. |
| **HD voices** | Natural panel voices from the open-source Kokoro model, downloaded once and run on the device. Free, private, and optional. |

### For lecturers and supervisors

| Feature | Details |
|---|---|
| **Defense Rooms** | A room per cohort (for example "BIT 400 2027 Defenses") with a join code, time limit, editable rubric and weights, strictness, focus areas and custom panelists. |
| **Question bank** | The lecturer's standard questions, mixed into every mock defense in the room. |
| **Cohort dashboard** | Readiness, last score, weakest area and sessions per student or group. Sort, filter and export CSV. Students choose what to share: scores are opt-out, transcripts are opt-in. |
| **Live Grading Mode** | During a real defense: AI-suggested questions on screen, quick notes per criterion, and a draft rubric score and written feedback at the end. **The lecturer always makes the final decision**, and the app says so. |
| **Supervisor view** | A supervisee's fix-list progress, with comments. |

Lecturer accounts start as pending and are approved by an admin.

### For admins

A full control room at `/admin`, behind a separate email and password sign-in:

| Section | What it covers |
|---|---|
| **Overview** | Students, lecturers, sign-ups, projects, defenses, rooms, 30-day AI cost and pending approvals |
| **Users** | Search, filters, CSV export, role changes, lecturer approval, Pro, suspension with a reason, and permanent deletion |
| **Analytics** | Activity, funnel, score distribution, weakest criteria, accounts by institution, role and level |
| **AI usage** | Daily cost chart, cost by feature, model and user, and the daily limits |
| **Sessions and Rooms** | Every mock defense and Defense Room, with the ability to end stuck sessions or delete rooms |
| **Announcements** | Banners for everyone, students or lecturers, with a style and an end date |
| **Platform** | Maintenance mode, an AI kill switch, the guest demo switch, lecturer sign-ups, the free allowance and a daily-limit multiplier, all live without a redeploy |
| **Audit log and System health** | Every admin action, plus live checks of the database, sign-in, storage, the Claude key and stuck sessions |

Admins see counts and scores only. They never see project titles, documents or transcripts.

---

## How it works

```mermaid
flowchart LR
    A["Upload chapters<br/>and slides"] --> B["Parse and split<br/>by chapter"]
    B --> C["Project Analysis<br/>(Opus 5.5)"]
    C --> D["Coach Me<br/>(Sonnet 5.5)"]
    C --> E["Mock Defense<br/>(Sonnet 5.5, streamed)"]
    E --> F["Verdict<br/>(Opus 5.5)"]
    F --> G["Progress and<br/>Retry weak spots"]
    G --> E
    F -.->|"shared with consent"| H["Lecturer's<br/>cohort dashboard"]
```

### One panel turn

```mermaid
sequenceDiagram
    participant S as Student
    participant App as Next.js route
    participant DB as Supabase
    participant C as Claude Sonnet 5.5
    S->>App: Answer (typed or spoken)
    App->>DB: Check session, caps, room settings
    App->>C: Cached project context + transcript + persona + rules
    C-->>App: Streams {speaker, reaction, question, followUp, targetArea}
    App-->>S: Question appears word by word (and is spoken)
    App->>DB: Save the turn and token usage
```

The panel follows strict rules: one question at a time, panelists take turns, at most two follow-ups per topic,
under 60 words, polite but sharp, and **never an invented fact about the project**.

---

## Built with Claude

### Claude Code built it

The whole app, from the first migration to production hardening, was built with **Claude Code**: the Next.js app, the
Postgres schema and its Row Level Security policies, the AI engines and their prompts, the tests and CI.

Claude Code also tested it like a user would. Through the **Supabase** and **Vercel** connectors and **Claude in Chrome**,
it ran real flows on the live site and read the database and logs to find what was wrong. Two examples:

- A student signing in for a second time was sent back to onboarding. The database showed the account had never been
  marked as onboarded, which traced back to a save that failed silently. Fixed, then confirmed by signing in on the live site.
- The first upload of a real thesis failed with "Something went wrong". Better logging showed a Row Level Security
  policy that rejected every new project. The fix was proven in a rolled-back transaction before it touched production.

### The Claude API runs it

| What | How Claude is used |
|---|---|
| **The panel** | Sonnet 5.5, **streamed**, so each question appears word by word and can be spoken as it arrives |
| **Analysis and verdicts** | Opus 5.5 for the judgments that need depth: weaknesses, scores, the questions that would sink you |
| **Reading the thesis** | Sonnet 5.5 pulls the title, programme, level and abstract from the front matter, copying rather than writing |
| **Structured outputs** | Every reply is a typed object (`messages.parse` with Zod schemas), so the app never parses free text |
| **Prompt caching** | The project's documents are a cached block, so every panel turn re-reads them at a fraction of the price |
| **Effort control** | Low effort for fast panel turns and thesis extraction, medium for analysis, coaching and verdicts |
| **Grounding and integrity** | Shared rules in every prompt: facts come only from the student's documents, and the coach explains work, never writes it |

Every call is logged with its tokens and cost, capped per student per day, and can be switched off from the admin
platform without a redeploy.

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser / installed PWA"]
    UI["React 19 UI<br/>Tailwind v4 + Radix"]
    Voice["Web Speech API<br/>+ Kokoro HD voices (Web Worker)"]
  end
  subgraph Vercel["Vercel (Dublin)"]
    MW["Middleware<br/>session refresh + route guard"]
    RH["Route Handlers + Server Actions<br/>Zod-validated, rate-limited"]
    AI["lib/ai engines<br/>analysis · coach · panel · verdict · live grading"]
  end
  subgraph Supabase["Supabase (eu-west-1)"]
    Auth["Auth<br/>Google OAuth + admin password"]
    DB[("Postgres<br/>RLS on every table")]
    ST[("Storage<br/>private bucket, signed URLs")]
  end
  Claude[["Anthropic Claude API"]]
  UI --> MW --> RH
  RH --> DB
  RH --> ST
  RH --> AI --> Claude
  UI -- "Continue with Google" --> Auth
```

The Claude key and the Supabase service-role key exist only on the server. Functions run in Dublin, next to the
database in Ireland, to keep every query short.

---

## The AI engines

All prompts live in [`lib/ai/prompts/`](lib/ai/prompts), one versioned file per engine. Every call goes through
`lib/ai/client.ts`, which validates the reply with Zod (retrying once on invalid JSON), logs tokens to `usage_log`, and
switches to deterministic mocks when `AI_MOCK=1`.

| Engine | Model | Output |
|---|---|---|
| Project Analysis | Opus 5.5 | Summary, problem, objectives, methodology, findings, weaknesses, discipline |
| Coach Me | Sonnet 5.5 | Pitches, slide plan, question bank, fix list, glossary, slide and pitch feedback |
| Panel | Sonnet 5.5, streamed | The next question, from the right panelist, with a reaction and a target area |
| Verdict | Opus 5.5 | Score, grade, six criteria, strengths, weaknesses, killer questions, per-answer scores |
| Live Grading | Sonnet, then Opus | Questions during the defense, then a draft rubric grade from the lecturer's notes |

- **Grounding.** Every prompt says: use only the student's documents for facts about the project, and say when something is missing. Never invent data, results or citations.
- **Integrity.** The coach explains the student's own work. It never writes chapters.
- **Prompt caching.** The project context block is cached, so each panel turn re-reads it at a tenth of the input price.
- **Long theses.** Above about 150k tokens, the engines use the chapter index and pull in the chapters most relevant to each turn.

---

## Cost per session

Measured from `usage_log` on the demo project, then scaled to a typical 40k-token thesis:

| Step | Demo project | Typical thesis |
|---|---|---|
| Project Analysis (once per project) | about $0.10 | about $0.30 |
| Full mock defense, 10 panel turns | about $0.03 | about $0.07 |
| Verdict | about $0.09 | about $0.25 |
| **One full defense with verdict** | **about $0.12** | **about $0.32** |
| Each Coach Me section | about $0.05 | about $0.08 |

Per-user daily caps, per-IP limits on the guest demo, an admin-controlled multiplier and an AI kill switch keep a bad
day bounded.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack), React 19, TypeScript strict |
| UI | Tailwind CSS v4, shadcn/ui on Radix, lucide-react icons, Framer Motion, Recharts |
| Data and auth | Supabase: Postgres with Row Level Security, Auth (Google OAuth), private Storage |
| AI | Anthropic `@anthropic-ai/sdk`: Claude Opus 5.5 and Sonnet 5.5, streaming, prompt caching, Zod-validated JSON |
| Documents | `unpdf` (PDF), `mammoth` (Word), `jszip` + XML (PowerPoint) |
| Voice | Web Speech API for speech-to-text and fallback voices, `kokoro-js` for on-device HD voices |
| State | TanStack Query (server state), Zustand (defense room) |
| Testing | Vitest, Playwright |
| Hosting | Vercel (functions in `dub1`), Supabase (`eu-west-1`) |

---

## Project structure

```
app/
  (marketing)/          landing, demo, guide, privacy, terms (public)
  (auth)/               Google sign-in, admin sign-in
  auth/                 OAuth callback, sign-out
  onboarding/           three screens: intro, role, institution
  (app)/                signed-in app
    home, project, coach, defend, progress, settings
    rooms/              lecturer Defense Rooms, cohort dashboard, live grading
    admin/              overview, users, analytics, usage, sessions, rooms,
                        announcements, institutions, platform, audit, system
  api/                  defense turns and verdicts, coach, live grading, demo,
                        share cards (og), account export
components/             ui primitives, panel avatars, defense room, verdict,
                        coach, lecturer, admin, shell, landing, guide
lib/
  ai/                   client, prompts (versioned), mocks
  supabase/             browser, server, admin and middleware clients
  voice/                speech recognition, device voices, Kokoro worker
  limits.ts             daily caps and rate limits
  rubric.ts scoring.ts  criteria, weights, readiness
supabase/
  migrations/           schema, RLS, storage policies, admin platform
  seed.sql              institutions
scripts/                promote-user, seed-demo, icon and share-image generators,
                        README screenshots
e2e/  tests/            Playwright and Vitest
```

---

## Data model

```mermaid
erDiagram
    profiles ||--o{ projects : owns
    profiles ||--o{ project_members : "belongs to"
    projects ||--o{ project_members : has
    projects ||--o{ documents : has
    projects ||--o{ coach_outputs : has
    projects ||--o{ defense_sessions : has
    defense_sessions ||--o{ turns : has
    defense_sessions ||--o| verdicts : gets
    profiles ||--o{ rooms : "runs (lecturer)"
    rooms ||--o{ room_members : has
    rooms ||--o{ room_questions : has
    rooms ||--o{ live_gradings : has
    institutions ||--o{ profiles : "home of"
    profiles ||--o{ usage_log : generates
```

Plus `project_invites`, `app_settings`, `announcements` and an append-only `admin_audit` table for the admin platform,
and `error_log` and `demo_usage` for monitoring and the guest demo limits.
Every table has Row Level Security.

---

## Security and privacy

- **Secrets stay on the server.** The Claude key and Supabase service-role key never reach the browser.
- **Row Level Security on every table.** A student can never read another student's documents, sessions or scores. This was tested on the live database with two accounts.
- **Roles are enforced by the database.** Users can't make themselves admin, Pro or an approved lecturer, and suspended users can't lift their own suspension.
- **Private storage.** Documents sit in a private bucket and are served through short-lived signed URLs.
- **Input checks.** Every request is validated with Zod. Uploads are checked for type and size (25 MB). Parsed text is stripped of scripts.
- **Rate limits.** Daily caps per user, burst limits on AI routes and the admin sign-in, and guest demo limits per network and overall, counted in the database so they hold across servers.
- **Browser hardening.** A Content-Security-Policy, HSTS, no framing, nosniff and a strict referrer policy.
- **Monitoring.** Unexpected server and browser errors are recorded (never with project content) and shown on the admin System page; `/api/health` serves uptime monitors. See the [operations runbook](docs/OPERATIONS.md).
- **Consent.** Students choose whether a lecturer's room sees their scores and transcripts.
- **No project content leaves the project.** Not in share cards, logs, analytics or the admin pages.
- **Deletion.** Students can export their data or delete their account and every document from Settings.

Read the plain-English [Privacy](https://brainiac-viva.vercel.app/privacy) and [Terms](https://brainiac-viva.vercel.app/terms) pages.

---

## Run it locally

**You need:** Node.js 20 or later, a Supabase project, an Anthropic API key and a Google OAuth client.

```powershell
npm install
copy .env.example .env.local
npm run dev
```

Then open http://localhost:3000. The landing, demo, guide, privacy and terms pages work before you add any keys.

### Environment variables

| Name | Where to find it | Visibility |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, API | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase, Project Settings, API keys (publishable) | Public, protected by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase, Project Settings, API keys (secret) | **Server only** |
| `ANTHROPIC_API_KEY` | console.anthropic.com | **Server only** |
| `NEXT_PUBLIC_APP_URL` | Your site's address | Public |

### Database

1. Run the files in `supabase/migrations/` in order (SQL editor, or `supabase db push`).
2. Run `supabase/seed.sql` to add the institutions.
3. Seed the demo project: `npm run seed:demo`.

<details>
<summary><b>Google sign-in, step by step</b></summary>

1. **Google Cloud Console:** create or pick a project.
2. **Google Auth Platform:** set the audience to *External*, the app name to "Brainiac Viva", and add your support email and logo. Publish the app, or add test users while in testing.
3. **Clients, Create client, Web application.** Under **Authorized redirect URIs** add `https://<your-project-ref>.supabase.co/auth/v1/callback`.
4. Copy the **Client ID** and **Client secret**.
5. **Supabase, Authentication, Sign In / Providers, Google:** enable it and paste both values.
6. **Supabase, Authentication, URL Configuration:** set the Site URL to your production address and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` to the redirect URLs.

Any Google account works, personal or school. Students and lecturers sign in with Google only.
</details>

<details>
<summary><b>Roles for testing</b></summary>

Sign in once with Google, then:

```powershell
npm run promote -- you@gmail.com lecturer
npm run promote -- you@gmail.com admin
npm run promote -- you@gmail.com pro
```

Admins can also sign in at `/admin-login` with an email and password account created in Supabase, Authentication, Users.
</details>

---

## Deploy

1. Import the GitHub repo in Vercel (framework: Next.js).
2. Add the five environment variables, with `NEXT_PUBLIC_APP_URL` set to your Vercel address as a **Config** (non-secret) variable.
3. In Supabase, URL Configuration: set the Site URL to the Vercel address and add `/auth/callback` on it to the redirect URLs.
4. Seed the demo once with `npm run seed:demo`.

`vercel.json` pins functions to Dublin (`dub1`), next to the Supabase project in `eu-west-1`.

---

## Testing

```powershell
npm test
```

Every push runs typecheck, lint, these tests and a production build in [GitHub Actions](.github/workflows/ci.yml).
25 Vitest unit tests cover grading, readiness, weighted rubric totals, "who answers what", speech metrics, the
streaming JSON reader, panel rotation, document splitting, thesis front-matter extraction and in-app browser detection.

```powershell
npm run test:e2e
```

A Playwright test runs the guest demo from the landing page through a mock defense to the verdict, against a dev server
with `AI_MOCK=1`, so it makes no paid calls. `npx playwright test -c scripts/readme-shots` regenerates the screenshots in
this README the same way.

---

## Design principles

- **Mobile first.** Designed at 360px for mid-range Android phones on mobile data, then scaled up. 44px tap targets, a bottom tab bar on phones and a sidebar on desktop.
- **Calm and premium.** A modern academic defense hall: maroon `#6E1630`, saffron `#F2A900`, ivory and charcoal, set in Sora and Inter. Dark by default.
- **Honest by design.** No fake testimonials or statistics. Every AI answer about a project is grounded in its documents.
- **Accessible.** WCAG 2.1 AA targets, keyboard navigation, captions for everything spoken, and `prefers-reduced-motion` respected.
- **Encouraging.** Microcopy that is warm and a little playful: *"Chale, breathe. You know this project better than anyone."*

---

## Limitations

- The panel's voice recognition depends on the browser's Web Speech API; on browsers without it, students type.
- HD voices download about 92 MB once and can be slow on low-end phones. Captions always appear first, and the device voice takes over if HD is late.
- Google's sign-in screen names the Supabase address until a custom auth domain is added.
- Pro is a database flag. Payments are a marked stub and not yet integrated.
- Scores are a practice signal from AI examiners, not a prediction of a real grade.

---

## Roadmap

- Payments for Pro (Mobile Money first)
- A custom auth domain on `brainiactechhub.dev`
- More institutions and department question banks
- Offline review of past transcripts and coaching
- Twi and other Ghanaian-language explanations in Coach Me

---

## Author

<div align="center">

**Built by [Francis Kusi](https://franciskusi.dev)**, BSc Business Information Technology student

A **[BrainiacTech Hub](https://brainiactechhub.dev)** product

<sub>Released under the <a href="LICENSE">MIT License</a>. Copyright (c) 2026 Francis Kusi.</sub>

</div>

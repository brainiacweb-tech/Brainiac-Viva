# Brainiac Viva

**Rehearse your defense before the panel does.**

A BrainiacTech Hub product · [brainiactechhub.dev](https://brainiactechhub.dev)  
Developed by **Francis Kusi**, BSc Business Information Technology student · [franciskusi.dev](https://franciskusi.dev)

Brainiac Viva is a mobile-first, installable web app (PWA) where final-year university students prepare for and rehearse their project defense (viva) against a panel of three AI lecturers. Lecturers and supervisors use it to set up Defense Rooms, check student readiness and get AI help when grading real defenses. It is a practice tool and does not guarantee grades.

> Status: **M1 – Foundation** complete (design system, landing page, Google sign-in, onboarding, app shell, PWA, full database schema with RLS). See [Build plan](#build-plan).

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser / PWA (Next.js client)"]
    UI[React UI · Tailwind v4 · shadcn/ui]
    Voice[Web Speech API<br/>STT + speechSynthesis]
  end
  subgraph Vercel["Vercel (Next.js 15 server)"]
    MW[Middleware<br/>session refresh + route guard]
    RH[Route Handlers & Server Actions<br/>Zod-validated]
    AI[lib/ai engines<br/>analysis · coach · panel · verdict]
  end
  subgraph Supabase
    Auth[Auth · Google OAuth]
    DB[(Postgres + RLS)]
    ST[(Storage · private bucket)]
  end
  Claude[[Anthropic Claude API]]
  UI --> MW --> RH
  RH --> DB
  RH --> ST
  RH --> AI --> Claude
  UI -- "Continue with Google" --> Auth
```

The Claude key and Supabase service-role key exist only on the server. Every table has Row Level Security. Documents are readable only by project members, never by lecturers or admins.

## Tech stack

Next.js 15 (App Router, TypeScript strict) · Tailwind CSS v4 · shadcn/ui (Radix) · lucide-react · Framer Motion · Supabase (Postgres, Auth, Storage) · Anthropic `@anthropic-ai/sdk` · Zod · TanStack Query · Zustand · Recharts · Vitest · Playwright.

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

The landing page, privacy, terms and demo pages work without any keys. Sign-in needs Supabase.

### Environment variables

| Name | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same | public, RLS protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | same | **server only** |
| `ANTHROPIC_API_KEY` | console.anthropic.com | **server only** |
| `NEXT_PUBLIC_APP_URL` | your URL | e.g. `http://localhost:3000` or the Vercel URL |

### Database

1. Create a Supabase project.
2. Run the migration in `supabase/migrations/` (SQL editor, or `supabase db push` with the Supabase CLI).
3. Run `supabase/seed.sql` to add institutions.

### Google sign-in (step by step)

1. **Google Cloud Console** → create (or pick) a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, set the app name "Brainiac Viva", support email, and add the scopes `openid`, `email`, `profile`. Publish the app (or add test users while in testing).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → *Web application*.
4. Under **Authorized redirect URIs** add:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
5. Copy the **Client ID** and **Client secret**.
6. **Supabase → Authentication → Providers → Google**: enable it and paste the Client ID and secret.
7. **Supabase → Authentication → URL Configuration**:
   - Site URL: your production URL (e.g. `https://brainiac-viva.vercel.app`)
   - Additional redirect URLs: `http://localhost:3000/auth/callback`, `https://brainiac-viva.vercel.app/auth/callback` (and `https://*-<team>.vercel.app/auth/callback` for previews).

Any Google account works (personal Gmail or school account). There is no email/password or magic-link login by design.

### Roles for testing

Sign in once with Google, then:

```bash
node --env-file=.env.local scripts/promote-user.mjs you@gmail.com lecturer   # approved lecturer
node --env-file=.env.local scripts/promote-user.mjs you@gmail.com admin
node --env-file=.env.local scripts/promote-user.mjs you@gmail.com pro
```

## Project structure

```
app/
  (marketing)/        landing, privacy, terms, demo (public)
  (auth)/login        Google sign-in
  auth/callback       OAuth code exchange → onboarding or app
  auth/signout
  onboarding/         3 screens + server action
  (app)/              signed-in app: home, project, coach, defend, progress, settings
  manifest.ts         PWA manifest
  offline/            offline fallback served by the service worker
components/
  ui/                 shadcn-style primitives
  panel/              panelist avatars (illustrated SVG), speaking indicator
  landing/ shell/ onboarding/ settings/ auth/ brand/
lib/
  supabase/           browser, server, admin and middleware clients
  ai/prompts/         versioned prompt builders (M2+)
  panel/panelists.ts  default panel personas + voices
supabase/
  migrations/         schema + RLS + storage policies
  seed.sql
scripts/              promote-user, icon generation
```

## Build plan

| Milestone | Scope | Status |
| --- | --- | --- |
| M1 | Foundation: design system, landing, Google auth, onboarding, PWA shell, schema + RLS | Done |
| M2 | Projects & documents: CRUD, upload, parsing (PDF/DOCX/PPTX), Project Analysis | Done |
| M3 | Mock Defense: setup, Defense Room UI, streaming panel engine, voice, transcripts, guest demo | Done |
| M4 | Verdict & Progress: grading, radar, share card, progress, retry weak spots | Done |
| M5 | Coach Me | Done |
| M6 | Group Mode | Done |
| M7 | Lecturer Portal | Done |
| M8 | Polish & ship: caps, admin, a11y pass, E2E, deploy | Done |

## How the AI engines work

All prompts live in `lib/ai/prompts/`, one versioned file per engine. Every call goes through `lib/ai/client.ts`, which validates the reply with Zod (retrying once on invalid JSON), logs tokens to `usage_log`, and switches to deterministic mocks when `AI_MOCK=1`.

| Engine | Model | What it does |
| --- | --- | --- |
| Project Analysis (`analysis.ts`) | Opus 5.5 | 5-line summary, problem, objectives, methodology, findings, weaknesses, discipline |
| Coach Me (`coach.ts`, `slideReview.ts`, `pitchFeedback.ts`) | Sonnet 5.5 | Pitches, slide plan, 15-25 likely questions with grounded model answers, fix list, glossary, slide and pitch feedback |
| Panel (`panel.ts`) | Sonnet 5.5, streamed | One question per turn from the right panelist, max 2 follow-ups per topic, mixes in the lecturer's question bank |
| Verdict (`verdict.ts`) | Opus 5.5 | Score /100, grade, 6 criteria, strengths, weaknesses, 3 killer questions, per-answer scores and better answers |
| Live Grading (`liveGrading.ts`) | Sonnet for questions, Opus for the draft | Questions for the real defense; a draft rubric grade from the lecturer's notes, which the lecturer edits |

**Grounding:** every prompt tells the model to use only the student's documents for facts about the project and to say when something is missing. The coach never writes chapters.

**Prompt caching:** the project context block (analysis plus chapter text) is the second system block and is cached, so each panel turn re-reads it at a tenth of the input price. Very long theses fall back to the chapter index plus the chapters most relevant to the turn.

### Cost per session

Measured from `usage_log` on the demo project (about 5k tokens of documents), then scaled to a typical 40k-token thesis:

| Step | Demo project | Typical thesis |
| --- | --- | --- |
| Project Analysis (once per project) | about $0.10 | about $0.30 |
| Full mock defense, 10 panel turns | about $0.03 | about $0.07 |
| Verdict | about $0.09 | about $0.25 |
| **One full defense with verdict** | **about $0.12** | **about $0.32** |
| Each Coach Me section | about $0.05 | about $0.08 |

Daily caps per user (in `lib/limits.ts`) and per-IP limits on the guest demo keep a bad day bounded. The admin page shows real cost by feature.

## Testing

```powershell
npm test
```
Unit tests (Vitest) cover grading, readiness, weighted rubric totals, "who answers what", speech metrics, the streaming JSON reader, panel rotation and document text splitting.

```powershell
npm run test:e2e
```
The Playwright test runs the guest demo end to end (landing, demo project, mock defense, verdict) against a dev server with `AI_MOCK=1`, so it makes no paid calls. It uses your installed Chrome. Stop any other dev server first.

## Deploy to Vercel

1. Import the GitHub repo in Vercel (framework: Next.js).
2. Add the five variables from `.env.example`, with `NEXT_PUBLIC_APP_URL` set to the Vercel URL.
3. In Supabase, Authentication, URL Configuration: set Site URL to the Vercel URL and add `https://<vercel-url>/auth/callback` to the redirect URLs.
4. Seed the demo once: `npm run seed:demo`.

`vercel.json` pins functions to Dublin (`dub1`), next to the Supabase project in eu-west-1.

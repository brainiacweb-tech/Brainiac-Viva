# Operations runbook

How Brainiac Viva runs in production, layer by layer, and what to do when something goes wrong.

Production: https://brainiac-viva.vercel.app · Hosting: Vercel (functions in `dub1`, Dublin) · Database, auth and storage: Supabase project `yjyklqwdjhwbbezyepeo` (`eu-west-1`, Ireland) · AI: Anthropic Claude.

## The stack, layer by layer

| Layer | What is in place | Where |
| --- | --- | --- |
| Frontend | Next.js 15 App Router, Tailwind v4, installable PWA with an offline page | `app/`, `components/` |
| APIs and backend logic | Route handlers and server actions; inputs checked with zod; friendly errors that never leak internals | `app/api/`, `lib/api.ts` |
| Database and storage | Postgres 17 with row level security on every table; private `documents` bucket, signed links only | `supabase/migrations/` |
| Auth and permissions | Google sign-in through Supabase; roles student, lecturer (admin-approved), admin; suspension; RLS checks membership on every read | `lib/auth.ts`, migrations |
| Hosting and deployment | Vercel builds every push to `main`; preview deploys for pull requests | Vercel project `brainiac-viva` |
| Cloud and compute | Serverless functions in Dublin, next to the database; long AI routes allowed up to 300 s | `vercel.json`, `maxDuration` in routes |
| CI/CD and version control | GitHub; every push runs typecheck, lint, unit tests and a production build | `.github/workflows/ci.yml` |
| Security | HTTPS only (HSTS), Content-Security-Policy, no framing, nosniff, strict referrer, microphone limited to this site; service key server-only; secrets never in the repo | `next.config.ts` |
| Rate limiting | Per-user daily AI caps in the database; per-minute burst limits; guest demo limits per network and overall, in the database | `lib/limits.ts`, `lib/panel/demo-limits.ts` |
| Caching and CDN | Landing, guide, privacy, terms and demo verdict are prerendered and served from Vercel's CDN; hashed static files cached for a year | build output |
| Load balancing and scaling | Vercel scales functions automatically; the app talks to Postgres through Supabase's HTTP API, so there is no connection pool to exhaust | n/a |
| Error tracking and logs | Server and browser errors stored in `error_log`, shown on Admin > System; AI usage and cost in `usage_log`; admin actions in `admin_audit` | `lib/error-log.ts` |
| Availability and recovery | `/api/health` for uptime monitors; maintenance mode and an AI switch on Admin > Platform; this runbook | `app/api/health/route.ts` |

## Account settings only the owner can change

These live in dashboards, not in the code. Check each before a wide rollout.

1. **Anthropic spending limit.** Console > Settings > Limits: set a monthly limit and an email alert at about 75%. This is the hard ceiling on AI cost.
2. **Supabase plan and backups.** The free plan pauses a project after a week without activity and keeps no daily backups. For real student data use Pro (daily backups, 7 days kept) and consider point-in-time recovery.
3. **Uptime monitor.** Point a free monitor (UptimeRobot or Better Stack) at `https://brainiac-viva.vercel.app/api/health` every 5 minutes, with email or SMS alerts. It returns 200 when the app and database answer, 503 when the database does not.
4. **Vercel plan and spend.** Confirm the plan allows 300-second functions (analysis and verdicts can take minutes) and set Spend Management alerts.
5. **Supabase auth URLs.** Site URL and redirect URLs must include the production domain, or Google sign-in returns to the wrong place.

## When something goes wrong

### First five minutes

1. Open **Admin > System**. It checks the database, sign-in, storage, the Claude key, and lists recent errors.
2. If students are actively harmed (wrong data, broken saves), turn on **Maintenance mode** in Admin > Platform. Admins keep access.
3. If AI is failing or costs spike, turn off **AI** in Admin > Platform. Coaching and the panel pause with a clear message; everything else works.

### A bad deploy

- Vercel dashboard > Deployments > the last good one > **Promote to Production** (instant rollback), or
- `git revert <commit>` and push to `main`.

Database migrations do not roll back with a deploy. Every migration in this repo only adds things (tables, columns, indexes, policies), so older code keeps working against a newer database.

### The database

- **Paused project (free plan):** Supabase dashboard > project > Restore. Takes a few minutes.
- **Data lost or corrupted:** Supabase dashboard > Database > Backups. Restore a daily backup, or a point in time if PITR is on. A restore replaces the whole database, so note the time of the problem first.
- **A migration needs undoing:** write a new migration that reverses it; never edit an applied one.

### AI provider outage

Students see "The AI panel is busy right now". Nothing is lost: projects, documents and past verdicts stay readable. Check https://status.anthropic.com. If it lasts, turn off AI in Admin > Platform so students get a clear message instead of retries.

### Abuse of the guest demo

Each network gets 25 demo starts and 25 verdicts a day, and all guests together 400 starts and 300 verdicts a day. Admin > System shows today's counts. To stop the demo entirely, turn off **Demo** in Admin > Platform.

### A leaked secret

1. Rotate it at the source: Supabase (API settings, service role key), Anthropic (API keys), Google Cloud (OAuth client secret, then update it in Supabase Auth > Providers).
2. Update the value in Vercel > Settings > Environment Variables and redeploy.
3. Check `admin_audit` and Supabase auth logs for use you did not make.

## Routine checks

- **Weekly:** Admin > System (errors, failed document parses, stuck sessions); Admin > Usage (AI cost trend).
- **Monthly:** Supabase advisors (Database > Advisors) for security and performance notices; `npm outdated` and dependency updates through a pull request.

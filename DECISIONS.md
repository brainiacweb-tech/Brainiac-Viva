# Decisions

Defaults chosen while building, so they can be revisited.

## M1 – Foundation

- **Manual scaffold instead of `create-next-app`.** The folder name has a space and capitals, which is not a valid npm package name. `package.json` is named `brainiac-viva`.
- **Next.js 15.5 + React 19 + TypeScript 6.** Pinned to Next 15 as specified. TypeScript 6 needs a `global.d.ts` declaring `*.css` side-effect imports.
- **shadcn/ui components written in-repo** (same API and file layout as the CLI output, `components.json` included) so the CLI can add more later without network-dependent init.
- **Tailwind v4 tokens in `app/globals.css`** with `@theme inline`. Dark mode is class-based (`next-themes`). **Default is dark for everyone**, regardless of the device setting; users can switch to light or system in the header toggle or Settings, and that choice is remembered. In dark mode the maroon is lifted to `#C24D6C` so it passes contrast on charcoal; saffron stays the single accent.
- **4-size type scale:** `text-small` (14), `text-body` (16), `text-title` (22), `text-display` (clamp 36–60).
- **Fonts:** Sora (headings, 500–700) and Inter (body) via `next/font/google`, self-hosted at build.
- **Profiles get `onboarded` and `settings` columns** (not in the original spec) so we can tell "signed in but not onboarded" apart from "role chosen", and store voice/theme preferences.
- **`role` is nullable** until onboarding. A DB trigger (`protect_profile_fields`) stops users from granting themselves admin, Pro or lecturer approval, and forces new lecturers to `pending`.
- **Profiles are created by a DB trigger** on `auth.users` insert (name and photo from Google metadata). The OAuth callback refreshes photo and email each sign-in.
- **Unlisted institutions:** the typed name is stored in `profiles.settings.institution_other` for an admin to add, instead of letting any user insert institutions.
- **Middleware is a no-op when Supabase env vars are missing**, so the marketing site and demo run with zero config.
- **Lecturers cannot read documents** (only `analysis` on `projects`, and only once the student joins their room with that project). Group and lecturer views of scores will go through security-definer RPCs that respect `share_scores` / `share_transcripts`.
- **Extra tables:** `project_invites` (invite by email or link for Group Mode). `usage_log` has cache read/write token columns for cost tracking.
- **Storage path convention:** `documents/{project_id}/{uuid}.{ext}`; storage RLS checks project membership from the first folder.
- **PWA without a plugin:** `app/manifest.ts` plus a hand-written `public/sw.js` that only caches static assets and an offline page. It never caches API, auth or document responses. Registered in production only.
- **Security headers** set in `next.config.ts`; microphone allowed for self (voice answers), camera and geolocation denied.

## Supabase project setup (BRAINIAC VIVA, eu-west-1)

- **Migrations applied:** `init`, `harden_functions`, `api_grants`, `rls_perf` (files in `supabase/migrations/`), then `seed.sql`.
- **Policy helpers live in a `private` schema** that the Data API doesn't expose, so `is_admin()` etc. can't be called over `/rest/v1/rpc`. Policies bind to functions by OID, so moving them kept every policy working. Trigger functions have no API execute grant at all. Only `join_room` and `accept_project_invite` are callable, and only when signed in (the two remaining advisor warnings are intentional).
- **Explicit table grants:** this project doesn't auto-grant new tables to API roles. `authenticated` gets table privileges and RLS decides rows; `anon` gets none; `usage_log` is server-write only.
- **`auth.uid()` wrapped as `(select auth.uid())`** in policies so it's evaluated once per query, plus indexes on all foreign keys.
- **`projects.owner_id` is locked** after insert by a trigger, so a group member can't take over a project.
- **Publishable key (`sb_publishable_…`)** used as `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead of the legacy JWT anon key.
- **Verified with SQL tests (rolled back):** a second student sees 0 of another student's projects/documents/sessions and updates 0 rows; the owner sees theirs; profile and owner-membership triggers fire; self-promotion to admin/Pro is blocked and choosing "lecturer" forces `pending`.

## M2 to M8

- **Grade scale:** A 70+, B 60-69, C 50-59, D 40-49, F below 40, the common Ghanaian university scale. Computed in code from the model's score, never by the model.
- **Readiness meter:** 60% recent verdict scores (newest weighted 3/2/1, and capped until 3 sessions so one lucky run can't read as "ready"), 25% coverage of the 6 question areas (an area counts once answered at 6/10 or better), 15% fix list done. Weights renormalise when there is no fix list yet.
- **Scores are server-written only.** Students can read their verdicts and turn scores but cannot insert or edit them; the verdict route writes with the service role after the model call. Students can only write a turn's answer columns.
- **Free tier:** 1 full mock defense with verdict, plus all coaching. `profiles.is_pro` unlocks unlimited sessions and 4x daily caps. Payments are a marked stub in `lib/billing.ts` (Paystack would fit Ghana best).
- **Daily AI caps per user** live in `lib/limits.ts`; per-minute rate limits are in memory per server instance, which is enough at this scale and needs no extra service.
- **Guest demo:** 5 panel turns, 3 starts per IP per day, nothing saved, a cookie stops a second verdict. The demo project is read with the service role and is the only project a guest can touch.
- **"Who answers what"** is a deterministic greedy assignment from each member's latest verdict criteria, capped so nobody owns more than their share. No AI call, so it's instant and free; members can override it.
- **Group invites are links, not emails.** The app sends no email; students share the link on WhatsApp, which is how groups actually talk.
- **Room consent:** joining a room shares scores by default (the student can switch it off on the spot), transcripts are off by default. Lecturers never see documents. `room_members` rows can only be created through `join_room`, and students can only change the two consent columns.
- **Live Grading** only works for projects linked to the lecturer's room (checked in the action, the API and the RLS policy). The AI reads the documents on the server; the lecturer sees the analysis summary, questions and a draft, never the files. The UI says the lecturer makes the final decision, and the draft must be saved explicitly as their grade.
- **Account deletion** removes storage files and projects the user owns (for the whole group), then the auth user; everything else cascades. Export is a single JSON download.
- **E2E covers the guest demo,** because the signed-in flow needs a real Google account. The upload, coach and signed-in defense paths were checked by hand and by scripts against the live database.
- **Admin sign-in (`/admin-login`)** uses email + password, at the owner's request; students and lecturers stay Google-only. The page signs straight back out any account that isn't `role = admin` and shows the same error as a wrong password, and it is rate-limited per IP and per email. The admin account is created in the Supabase dashboard, never in code or migrations, so no password lives in the repo. Supabase's Email provider must stay enabled for this; the app has no email sign-up screen, and a self-made email account can never become admin (the profile trigger blocks it).

## Admin platform (Dec 2026)
- Platform switches (maintenance mode, AI kill switch, guest demo, lecturer sign-ups, free defenses, daily-limit multiplier) live in `app_settings`, read through `lib/settings.ts` with a 30 s cache that is cleared the moment an admin saves.
- Suspension sets `profiles.suspended_at` and also bans the user in Supabase Auth, so their session can't refresh. Only admins can change it (enforced by the `protect_profile_fields` trigger, not just the UI).
- Every admin action is written to `admin_audit` by the server. Admins can read the log; nobody can edit it from the app.
- Admin pages show counts, scores and setup choices only. Project titles, documents and transcripts are never shown to admins.
- Admin accounts can't be changed or deleted from the dashboard, to stop accidental lock-outs.

## Panel voices (Dec 2026)
- Default: the browser's own voices, now ranked so each judge gets the most natural voice installed (Edge "Natural", Google, Apple "Enhanced"), matched to the judge's gender, never pitch-shifted, spoken sentence by sentence.
- Optional "HD voices": Kokoro-82M (Apache-2.0), run on the device with kokoro-js in a Web Worker. About 92 MB (q8), downloaded once per device on the user's choice and kept in the browser cache. Free, no API key, and no text leaves the device.
- The site is cross-origin isolated (COOP same-origin + COEP credentialless) so the model can use several CPU cores. "credentialless" keeps third-party images such as Google profile photos loading.
- If an HD voice hasn't started within 12 s (slow phone), that question falls back to the device voice. Captions are always on screen.

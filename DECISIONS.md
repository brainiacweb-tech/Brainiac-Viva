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

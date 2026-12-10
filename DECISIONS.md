# Decisions

Defaults chosen while building, so they can be revisited.

## M1 – Foundation

- **Manual scaffold instead of `create-next-app`.** The folder name has a space and capitals, which is not a valid npm package name. `package.json` is named `brainiac-viva`.
- **Next.js 15.5 + React 19 + TypeScript 6.** Pinned to Next 15 as specified. TypeScript 6 needs a `global.d.ts` declaring `*.css` side-effect imports.
- **shadcn/ui components written in-repo** (same API and file layout as the CLI output, `components.json` included) so the CLI can add more later without network-dependent init.
- **Tailwind v4 tokens in `app/globals.css`** with `@theme inline`. Dark mode is class-based (`next-themes`, default "system"). In dark mode the maroon is lifted to `#C24D6C` so it passes contrast on charcoal; saffron stays the single accent.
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

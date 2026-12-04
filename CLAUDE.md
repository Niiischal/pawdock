# Pawdock — project brief for Claude Code

Pawdock is a shared pet-care app for households with dogs and cats, on iOS and Android. Everyone who looks after a pet sees the same profile, routines, health records and reminders, and can see who did what. Anyone can share or snap a document (vaccination card, vet PDF, receipt, link) into the **Inbox**, and AI drafts the matching record or reminder for a person to confirm.

The home screen answers one question: **"What does my pet need today?"**

Read these before writing code:

- `docs/product-definition.md` — the full product spec (features, release scope, pricing, AI principles, notifications). Source of truth for *what* to build.
- `docs/implementation-notes.md` — data model, security rules, flows. Source of truth for *how*.
- `design/design-system.md` — visual and writing rules.
- `design/screens/png/*.png` — every MVP screen, light and dark (`*Dark.png`). Build screens to match these. `design/screens/html/` has the same screens as HTML if you need exact values.
- `design/theme.ts` and `design/tokens.json` — colours (light + dark), type, spacing, radii.

---

## Locked decisions (do not change without asking)

| Decision | Value |
| --- | --- |
| Pets at launch | Dogs and cats only; keep `species` extensible |
| Ownership | A pet belongs to exactly one **household**, never to a user. A user can belong to many households |
| Platforms | iOS and Android from one codebase |
| Inbox | Save first, always. AI enriches in the background. Saving never waits for or depends on AI |
| AI | Suggests only. No record, reminder or expense is created without a person confirming. No medical advice or diagnosis |
| Share extension | Reuse the existing CloA share-extension code (expected in `../cloa`). Inspect it first and wrap it behind a small typed interface; feature code must not depend on CloA internals |
| Pricing | Free: 1 pet, owner + 1 member, full routines/reminders/health, 5 AI reads/month, 100 photos. Plus (per household): unlimited pets/members, sitter access, unlimited AI, expense insights, full memories. Enforce limits **server-side**. Never delete data on downgrade (over-limit items become read-only) |
| Safety is never paywalled | Reminders, routines, health records and appointments stay free |

---

## Stack

- **App:** React Native + Expo (latest stable SDK at project start), TypeScript strict, Expo Router, development builds (not Expo Go — the share extension needs native code).
- **State/data:** TanStack Query (server state), Zustand (small local UI state), React Hook Form + Zod (forms and validation).
- **Backend:** Supabase — Auth, Postgres with Row Level Security, Storage (private buckets), Edge Functions for trusted operations, a database-backed job queue for AI work.
- **AI:** called only from the server (Edge Function / worker). Start with a small, cheap model for extraction; escalate hard documents to a stronger one. Validate every AI output with Zod.
- **Notifications:** Expo Notifications.
- **Payments (later):** RevenueCat or native store billing.
- **Analytics (later):** PostHog.
- **Icons:** `lucide-react-native` (outline, 1.75 stroke). **Font:** Figtree via `@expo-google-fonts/figtree`.

Check current versions and docs before installing; don't rely on memory for library APIs.

### Suggested repo layout

```
apps/mobile/            Expo app (Expo Router: app/(auth), app/(onboarding), app/(tabs))
  src/features/<feature>/   screens, hooks, services per feature (pets, today, inbox, household...)
  src/ui/                   shared components built on the theme
  src/theme/                theme.ts (copy from design/), ThemeProvider, useTheme()
packages/shared/        Zod schemas + TypeScript types shared by app and functions
supabase/
  migrations/           SQL migrations (numbered)
  functions/            Edge Functions
  tests/                RLS / policy tests
design/  docs/          handoff material (read-only reference)
```

---

## Design rules (apply to every screen)

- **Never hard-code colours.** Use `useTheme()` with the tokens from `design/theme.ts`. Every screen must work in light and dark (follow the system setting).
- One primary action per screen, in `brand`. Cards use a `border` hairline, not shadows; only bottom sheets get `shadow.sheet`.
- 16px side gutter; 24px between sections; 12px between rows/cards. Radii: buttons/rows 12, cards/sheets 20, avatars/pills full.
- Touch targets at least 44×44. Real accessibility labels on icon-only buttons.
- Copy: sentence case, plain and kind, refer to the pet by name ("Max's breakfast is due"). Show **who and when** on completed tasks ("Fed by Sam, 7:42am").
- `accent` (warm sand) is only for memory content (milestones, birthdays, photos). Status colours: success = done, warning = due soon / AI field to check, danger = overdue.
- No emoji in the UI. Pet photos fall back to an initial on a soft tint (see screens).
- Logo files are in `design/logo/` (use `pawdock-logo-white.svg` on dark backgrounds; app icon is `pawdock-app-icon.png`).

---

## Security rules (non-negotiable)

- Every household-owned table has `household_id` and RLS that checks membership through `is_household_member()` / `has_household_role()` helper functions.
- Membership changes, invitation acceptance, ownership transfer and household creation happen only in **trusted server code** (Edge Functions or `security definer` RPCs with a fixed `search_path`). Clients never write `household_members` directly.
- `household_id` and `created_by` cannot be changed after insert (trigger). Any referenced `pet_id` / `routine_id` must belong to the same household (trigger or checked in RPC).
- Storage buckets are private. Access via signed URLs. Paths are scoped `{household_id}/...` but authorization is checked against the owning record, not the folder name.
- The service-role key never ships in the app bundle. Use `.env` / EAS secrets; commit only `.env.example`.
- Treat shared content and AI output as untrusted. Validate URLs, MIME types and sizes; protect URL fetching against SSRF.
- Write RLS tests: an outsider and a removed member must not be able to read or write anything.

---

## Roles

| Role | View | Add / edit own entries | Delete others' entries, delete pet | Manage members | Billing, delete household |
| --- | --- | --- | --- | --- | --- |
| Owner | All | Yes | Yes | Yes | Yes |
| Admin | All | Yes | Yes | Yes | No |
| Member | All | Yes | No | No | No |
| Caregiver (v1, later) | Selected pets + care guide | Tasks, notes, photos | No | No | No |

The first person invited joins as **Admin** by default; later invitees as Member.

---

## Sprint 1 — Foundation ✅ Done

Goal: a person can sign up, get a household, add their first pet with a daily routine, and land on a working Today screen in light and dark mode, on both platforms.

| # | Task | Done when |
| --- | --- | --- |
| 1 | Create the Expo + TypeScript project, Expo Router, lint/format, strict TS | App boots on iOS simulator and Android emulator from a dev build |
| 2 | Theme: copy `design/theme.ts`, ThemeProvider with light/dark from system, Figtree fonts, base UI components (Text, Button, Card, Input, Chip, Avatar, ListRow, TabBar) | A component preview screen shows all components correctly in both modes |
| 3 | Supabase project config, typed client, `.env.example`, generated DB types | App connects to the dev project; no secrets committed |
| 4 | Migrations: profiles, households, household_members, pets, care_routines, care_task_logs (see implementation notes) + helper functions + RLS + `updated_at` and immutability triggers + profile-on-signup trigger | `supabase db reset` runs clean; RLS tests pass for member, outsider and removed member |
| 5 | Email sign up / sign in / sign out, session persistence | Restarting the app keeps you signed in |
| 6 | `ensure_household` RPC (idempotent; household + owner membership in one transaction), called on every session start with device timezone | New user always has exactly one household with themselves as owner; timezone is set from device |
| 7 | Onboarding: Welcome → Add pet (name, dog/cat, photo, breed, birthday) → Daily routines (presets per species, editable times, on/off, up to 3 times per routine) | Matches `Welcome`, `AddPet`, `Routines` screens; pet and routines saved |
| 8 | Tab shell: Today, Pets, + (placeholder), Inbox (placeholder), Household (placeholder) | Matches tab bar in screens |
| 9 | Today screen: today's tasks generated from routines, one-tap complete (logs who and when), progress bar, overdue/due-soon/due/done states, day-one suppression, pet filter chips | Matches `Main` screen; completing on one device shows "Fed by …" on another after refresh |
| 10 | Pets list + basic pet profile header | Matches `PetsList` and profile header |

Out of scope for Sprint 1: invites, Inbox/share extension, AI, health records, notifications, payments. (Sprints 2–5 are listed in `docs/implementation-notes.md`.)

**Before beta checklist (deferred from Sprint 1):**
- [ ] Test on iPhone SE (small screen) — Today screen layout, chip row, task rows

---

## How to work in this repo

- Before a sizeable change, state the plan briefly, then implement in small, reviewable commits (conventional commit messages).
- Run typecheck, lint and tests before saying something is done. Add tests for RLS policies and for any non-trivial logic (task generation, recurrence, limits).
- Ask before: adding a paid service, changing a locked decision, changing the data model in a way that breaks earlier migrations, or deleting files.
- Never invent product behaviour that contradicts `docs/product-definition.md`; if it's unclear, ask.
- Keep this file up to date when decisions change.

### Start commands

```bash
pnpm db:start                        # start local Supabase (skips heavy services)
pnpm --filter mobile start           # start Expo dev server
pnpm --filter mobile ios             # open on iOS simulator
pnpm typecheck && pnpm lint && pnpm test   # full check before committing
```

### Database workflow

The app connects to **local Supabase** by default (`.env` points to `127.0.0.1`).

- Always apply migrations locally first: `pnpm db:push` (or `supabase migration up`) then `pnpm db:test`.
- Run RLS tests with `psql … -f supabase/tests/rls_test.sql` (the `pnpm db:test` command has a Docker mount issue on external drives; psql works fine).
- Only push to the remote project (`supabase db push --remote`) when explicitly asked.
- Regenerate types after any migration that changes the DB schema: `pnpm db:types`.

### Key decisions made during Sprint 1

**Household timezone**
- `households.timezone` is an IANA string (default `'UTC'`).
- `ensure_household(p_timezone)` accepts the device timezone on every session start. It sets the timezone for new households and backfills existing ones that still have `'UTC'`. It never overwrites a real timezone — a travelling member cannot shift the household schedule.
- The app calls `ensure_household` with `Intl.DateTimeFormat().resolvedOptions().timeZone` in `_layout.tsx`.
- All time comparisons (Today screen, task status) use the household timezone via `Intl.DateTimeFormat`.

**Task status**
`taskStatus()` in `src/features/today/taskUtils.ts` returns one of:
- `'done'` — logged as done or skipped
- `'overdue'` — scheduled time has passed
- `'due-soon'` — scheduled within the next 60 minutes
- `'due'` — scheduled later today
- `'not_tracked'` — slot was before the routine's creation time on the creation day (day-one suppression). The Today screen filters these out entirely; they are not shown and do not count in progress.

> **Sprint 2 note:** `not_tracked` lives only in the client. When adding push notifications, move the rule into `today_tasks` SQL so the server and client agree on which slots are visible.

**Time formatting**
All time display goes through `src/lib/timeFormat.ts`:
- `formatHMS(hms)` — formats a `HH:MM:SS` string for display
- `localDateInTz(tz)` — returns `'YYYY-MM-DD'` in the given IANA timezone
- `nowInTz(tz)` — returns `{ hours, minutes }` in the given IANA timezone

Never use `new Date().toISOString().slice(0, 10)` for the current date — it gives the UTC date, which is wrong for users east of UTC.

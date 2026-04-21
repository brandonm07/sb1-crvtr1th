# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Behavioral guidelines

Guidelines to reduce common LLM coding mistakes. These bias toward caution over speed — for trivial tasks, use judgment.

### 1. Think before coding

Don't assume. Don't hide confusion. Surface tradeoffs.

- State assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them. Don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity first

Minimum code that solves the problem. Nothing speculative.

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

### 3. Surgical changes

Touch only what you must. Clean up only your own mess.

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.
- Remove imports/variables/functions that *your* changes made unused. Don't remove pre-existing dead code unless asked.
- Every changed line should trace directly to the user's request.

### 4. Goal-driven execution

Define success criteria. Loop until verified.

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan with verification checks per step.

## Commands

```bash
npm install         # install deps
npm run dev         # Vite dev server
npm run build       # production build (vite build)
npm run preview     # preview production build
npm run lint        # ESLint over the repo
npm run typecheck   # tsc --noEmit -p tsconfig.app.json
```

No test framework is configured. There is no `test` script; don't fabricate one. If adding tests, confirm the framework choice first.

Supabase env vars are required at runtime — `src/lib/supabase.ts` throws if either is missing:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Place them in a local `.env` (gitignored). Vite only exposes vars prefixed with `VITE_` to the client.

## Architecture

This is a Vite + React 18 + TypeScript SPA for a church/ministry management system ("Ministry Management System"). The backend is Supabase (Postgres + Auth + RLS). There is no server-side code in this repo — all data access runs in the browser against Supabase with the anon key, gated by Row-Level Security.

### Entry point and top-level shell

- `src/main.tsx` wraps `<App />` in `<AuthProvider>` (from `src/lib/auth.tsx`). Everything below assumes auth context is available.
- `src/App.tsx` is `MinistryHub`, a single large component (~1500 lines) that owns most top-level state (members, events, sermons, tasks, prayers, visits, timer, etc.) and renders every tab inline *except* the handful that are extracted as components. When `!user`, it renders `<Login />`; otherwise it switches on `activeTab`.
- Extracted feature components live in `src/components/`: `Login`, `MemberManagement`, `GivingManagement`, `ContributionStatement`, `PastorDashboard`. New large features should follow that pattern (extract a component under `components/`) rather than grow `App.tsx` further.

### Data layer (`src/lib/`)

- `supabase.ts` — single `supabase` client instance. Import from here; don't instantiate elsewhere.
- `auth.tsx` — `AuthProvider` + `useAuth()` hook. Exposes `user`, `profile`, `session`, `loading`, `signIn`, `signUp`, `signOut`, `hasAccess(roles)`, `isLeadership()`. Roles: `senior_pastor | assistant_pastor | staff | member`. `isLeadership()` = senior or assistant pastor; use it to gate UI. The provider listens to `onAuthStateChange` and refetches the profile row on session changes.
- `db.ts` — the single façade for all DB access. Exports the `db` object with per-table namespaces (`db.members`, `db.events`, `db.sermons`, `db.tasks`, `db.prayerRequests`, `db.visits`, `db.sermonNotes`, `db.aiChat`, `db.bibleBookmarks`, `db.donations`, `db.careTemplates`, `db.careMessages`, `db.delegation`, `db.sabbathSettings`, `db.meetingReports`). Every namespace follows the same `getAll/create/update/delete` shape (plus a few specialized queries like `donations.getByYear`, `donations.getMemberYearSummary`, `donations.updateMemberGivingTotal`). All TypeScript interfaces for rows (`Member`, `Donation`, `Event`, `Sermon`, etc.) are also defined here — import types from `./lib/db`, not from individual components.
- `export.ts` — client-only CSV export for members and printable Avery-5160 mailing labels rendered into a popup window.

When adding a new table: add the migration under `supabase/migrations/`, then add both the TS interface and the CRUD namespace to `db.ts`. Don't call `supabase.from(...)` directly from components.

### Supabase schema and RLS conventions

Migrations live in `supabase/migrations/` with timestamped filenames. Each file starts with a `/* ... */` block documenting tables, security, and rationale — match that style for new migrations.

Important schema facts when modifying auth/permissions:

- The `profiles` table has `id` = `auth.users.id` and `role` in (`senior_pastor`, `assistant_pastor`, `staff`, `member`). A trigger `on_auth_user_created` on `auth.users` auto-creates the profile using `raw_user_meta_data->>'full_name'` and `->>'role'`, so `signUp` passes those in the `data` option.
- RLS policies must **not** query `profiles` directly from a policy on `profiles` — that caused infinite recursion (see `20260106133847_fix_profiles_rls_infinite_recursion.sql`). Use the `public.get_user_role(uuid)` `SECURITY DEFINER` function instead. For other tables' policies that need role checks, either use `get_user_role(auth.uid())` or the `EXISTS (SELECT 1 FROM profiles ...)` pattern (both are used in existing migrations).
- Wrap `auth.uid()` in `(SELECT auth.uid())` inside policies to let Postgres cache it per-statement (performance fix in `20260106034926_fix_profiles_rls_performance.sql`).
- Pastor-tools tables (`care_messages_sent`, `delegation_queue`, `meeting_reports`, `care_message_templates` writes) restrict access to leadership roles (`senior_pastor`, `assistant_pastor`, `staff`). Regular `members`/`events`/`sermons`/etc. tables allow any authenticated user.
- `donations.amount` is `numeric(10,2)` — preserve decimal precision; never store money as float.

### Styling and UI conventions

From `.bolt/prompt` (product direction):

- Use **Tailwind CSS** utilities and **`lucide-react`** icons only. Don't add other UI/icon/component libraries unless explicitly requested.
- Designs should be production-quality, not cookie-cutter. The existing palette leans on `red-600`/`orange-600` gradients and `stone-*` neutrals — match it for new screens.
- `vite.config.ts` excludes `lucide-react` from dep optimization; keep it that way.

### TypeScript

`tsconfig.app.json` has `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. `npm run lint` runs the flat ESLint config with `typescript-eslint` + React Hooks rules. Run both `lint` and `typecheck` before declaring work done — CI equivalents aren't wired up, so local verification is the gate.

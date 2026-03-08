# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Dev server with Turbopack (localhost:3000)
npm run build      # Production build
npm run lint       # ESLint
npx tsc --noEmit   # Type check without building
npx prisma migrate dev --name <name>   # Create and apply a migration
npx prisma studio  # Visual DB browser
npx prisma generate  # Regenerate client after schema changes
```

## Database Setup

1. Edit `.env` and set `DATABASE_URL` to your Postgres connection string:
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/homebuilder?schema=public"
   ```
2. Run `npx prisma migrate dev --name init` to apply the schema.
3. Set `ANTHROPIC_API_KEY` in `.env` to enable AI features.

## Architecture

**Next.js App Router** with route groups:
- `app/(app)/` — authenticated shell; all pages here share the sidebar layout via `app/(app)/layout.tsx`
- `app/(app)/dashboard/` — project list
- `app/(app)/projects/new/` — project creation form
- `app/(app)/projects/[projectId]/` — project-scoped pages with their own layout (`layout.tsx` renders the project-aware `Sidebar`)
  - `overview/` — summary cards, recent expenses, phase progress
  - `phases/` — phase + task management (client component, fetches via API)
  - `budget/` — budget vs actual by phase and category (server component)
  - `expenses/` — expense log with Google Sheets CSV import
  - `plans/` — PDF upload and AI plan parsing

**API routes** at `app/api/`:
- `projects/` — CRUD for projects (POST auto-seeds 12 construction phases + tasks)
- `projects/[projectId]/phases/` — PATCH phase status/dates
- `projects/[projectId]/tasks/` — POST/PATCH/DELETE tasks
- `projects/[projectId]/expenses/` — POST (single or bulk array), PATCH, DELETE
- `projects/[projectId]/documents/` — multipart file upload, saved to `public/uploads/[projectId]/`
- `ai/parse-expenses/` — send CSV string → Claude returns structured expense JSON
- `ai/parse-plan/` — send document URL → Claude Vision parses PDF architectural plan
- `ai/suggest-tasks/` — send phase name → Claude returns task suggestions

**Prisma schema** at `prisma/schema.prisma`. Config (including DB URL) lives in `prisma.config.ts` (Prisma 7 pattern — URL is NOT in schema.prisma).

**Shared utilities** at `lib/utils/construction-phases.ts`:
- `PHASE_TEMPLATES` — the 12 canonical phases used to seed every new project
- `formatCurrency`, `formatDate`
- `BUDGET_CATEGORY_LABELS`, `PHASE_STATUS_LABELS`, `TASK_STATUS_LABELS`

## UI Components

Uses `shadcn/ui` with `@base-ui/react` (not Radix UI). Key differences from standard shadcn:
- `Button` does **not** support `asChild`. Use `buttonVariants()` + `cn()` on `<Link>` or `<a>` elements instead.
- `DialogTrigger` does **not** support `asChild`.
- `Select.onValueChange` returns `string | null` — always guard with `?? fallback` or `v && fn(v)`.

## AI Features

All Claude calls are server-side only (`app/api/ai/`). Pattern:
1. Validate `ANTHROPIC_API_KEY` is set, return 503 if not
2. Call `client.messages.create()` with `claude-sonnet-4-6`
3. Parse response as JSON (prompt instructs Claude to return only JSON)
4. Return parsed data or error

For PDF parsing (`parse-plan`), the file is read from `public/uploads/` and sent as base64 `application/pdf` document to Claude's messages API.

## Data Flow: Google Sheets Import

1. User exports sheet as CSV
2. Uploads CSV file in the Expenses page
3. CSV text is sent to `/api/ai/parse-expenses`
4. Claude maps columns → structured expense rows (infers category, cleans dates)
5. User reviews in a dialog before confirming import
6. Bulk POST to `/api/projects/[projectId]/expenses` with array body

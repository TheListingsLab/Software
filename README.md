# Lab OS

Internal operations platform for The Listings Lab. Replaces the 46-table Airtable base with a normalized Postgres source-of-truth and a real query/analytics layer.

See [`PLAN.md`](./PLAN.md) for the full roadmap.

## Status: Phase 0 (Foundations)

Shipped:
- Next.js 15 App Router + TypeScript (strict)
- Postgres 16 via Drizzle ORM + Drizzle Kit migrations
- Clerk auth (route middleware + protected pages)
- tRPC v11 (`/api/trpc`) with `protectedProcedure` and `roleProcedure`
- RBAC primitives: `app_users`, `role_assignments`, role enum
- `audit_log` table + `recordAudit()` helper, wired into `access_denied` events
- Local Postgres via `docker-compose.yml`
- GitHub Actions CI: lint, typecheck, generate + run migrations

## Requirements

- Node 20.11+
- Docker (for local Postgres)
- A Clerk dev application — get keys at https://dashboard.clerk.com

## Setup

```bash
cp .env.example .env
# fill in NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY

npm install
npm run db:up           # start Postgres
npm run db:generate     # (only if you changed schema)
npm run db:migrate      # apply migrations
npm run dev
```

Open http://localhost:3000.

## Layout

```
src/
  app/                          Next.js App Router
    api/trpc/[trpc]/route.ts    tRPC fetch adapter
    api/health/route.ts         plain health endpoint
    dashboard/page.tsx          signed-in landing
    page.tsx                    public landing
    providers.tsx               tRPC + react-query providers
    layout.tsx                  ClerkProvider + globals
  middleware.ts                 Clerk route protection
  lib/
    env.ts                      zod-validated env
    trpc-client.ts              client-side trpc react hooks
  server/
    auth/
      rbac.ts                   hasRole() helper
      sync-user.ts              upsert Clerk user → app_users on each request
    db/
      index.ts                  Drizzle client (pooled)
      audit.ts                  recordAudit()
      migrate.ts                runner used by `db:migrate`
      schema/
        rbac.ts                 app_users, role_assignments, role enum
        audit.ts                audit_log + audit_action enum
      migrations/               generated SQL
    trpc/
      context.ts                builds Context from Clerk session
      trpc.ts                   router/publicProcedure/protectedProcedure/roleProcedure
      routers/
        _app.ts                 root router
        health.ts               ping + db check
        me.ts                   whoami
```

## RBAC model

Roles are enumerated in `role` (`admin`, `sales`, `finance`, `success`, `ops`, `marketing`, `hr`, `viewer`). A user can hold multiple roles via `role_assignments`. `admin` implicitly satisfies any required role.

To assign a role manually for now (until the admin UI lands in a later phase):

```sql
insert into role_assignments (user_id, role)
values ('<uuid from app_users>', 'admin');
```

## Audit log

Every `access_denied` is recorded automatically by `roleProcedure`. Mutations in later phases should call `recordAudit({ ... })` from inside the transaction. Indexed by `occurred_at`, `(entity, entity_id)`, and `actor_id`.

## CI

`.github/workflows/ci.yml` runs on push and PR:
- `lint-typecheck` — eslint + `tsc --noEmit`
- `migrations` — spins up Postgres, regenerates and applies migrations against a clean DB

## Next: Phase 1 — Sales Core

- `people` table (contacts/leads/members/team) + ingestion from Acuity & Stripe
- `calls` table with type enum (discovery / strategy / enrollment / coaching)
- Pipeline view (kanban) + call detail
- Setter dashboards

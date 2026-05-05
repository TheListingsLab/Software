# The Listings Lab — Custom Operations Platform

## 1. What I found in Airtable

One base: **🏡 The Listings Lab Company**, **46 tables**. It's the entire business in a spreadsheet:

| Domain | Tables (highlights) |
|---|---|
| Members / Coaching | Members (321 fields), Member Calls, Intake & Support Forms (241), Quarterly Call Forms (99), Commitment Log, Quarterly Focus, Homework Submissions, Kolbe-A Reviews, Wins, Referrals, Offboarding |
| Sales | Sales Call Results (61), Acuity Report, Setters, Scripts, A/B Test Log |
| Finance | Finance (107), P&L, Expenses, Payments, Payment/Contract Links |
| Marketing / Ops | Offers (116), Events (204), Funnels & Ads Setups (93), Systems Setups (126), SOPs |
| HR | Team (125), Hiring (70), Roles, Performance Review, Time-Off, Learning System |
| Strategy | Vision, Value Chain, New Projects, Goals, Objectives, Tasks |
| Reporting | KPIs (427 fields), Member's Numbers, Data |

## 2. Why Airtable hurts when you try to *use* the data

- **Wide tables, no joins.** "Members" with 321 fields and "KPIs" with 427 are flat denormalized sheets. Lookups/rollups simulate joins but can't aggregate across more than one hop without breaking.
- **No real query layer.** No SQL, no window functions, no cohort analysis. "How many members who came from Setter X in Q1 churned within 90 days?" is effectively unanswerable in-product.
- **Reporting is screenshots.** Interface Designer is a viewer, not a BI tool. Charts are per-base and don't drill through.
- **Automation tax.** Triggering external systems (GHL, Stripe, Acuity) goes through Zapier/Make, which becomes another opaque debugging surface.
- **Permissions are coarse.** A setter can see fields they shouldn't; redaction is by view, not by row-level policy.
- **Performance.** Tables >50k rows and 100+ fields are sluggish to filter; formulas recompute on edit.
- **Schema drift.** "🖥 Systems Setups copy", "Table 44", "Test" — there's no migration history, no environments.

## 3. What I'd build

A **single internal platform** ("Lab OS") with a **Postgres source-of-truth**, a clean domain model, a **TypeScript API**, a **Next.js operator app**, and a **read-replica + warehouse for analytics**. Modules map onto the existing Airtable domains, but the data model is normalized and the UI is task-centric instead of grid-centric.

### 3.1 Stack

- **DB:** Postgres 16 (Supabase or RDS). Row-level security on every table.
- **API:** TypeScript, tRPC or NestJS. Zod schemas shared with frontend.
- **Frontend:** Next.js 15 (App Router), shadcn/ui, TanStack Table for the few grid views that genuinely need them.
- **Auth:** Clerk or WorkOS (SSO + role-based + per-row policies).
- **Background jobs:** Inngest or Temporal for sales pipeline transitions, payment reconciliation, churn risk scoring.
- **Integrations:** Stripe (Payments), GHL (CRM/opportunities), Acuity (booking), Discord (notifications), Twilio (SMS).
- **Analytics:** Postgres logical replication → ClickHouse or DuckDB, with Metabase or Evidence.dev for dashboards. **This is the unlock** — the core reason to leave Airtable.
- **File storage:** S3 / R2 (call recordings, attachments).
- **Deploy:** Vercel (frontend) + Fly/Render (workers) + managed Postgres.

### 3.2 Domain model (normalized, ~25 core tables instead of 46 wide ones)

```
people              → contacts, leads, members, team, alumni (one table, types differentiate)
organizations       → brokerages / partners
programs            → offers, tiers, cohorts
enrollments         → person × program with start/end/status
calls               → discovery, strategy, enrollment, member coaching (one table, type column)
payments            → stripe-ish ledger entries, refunds
invoices / contracts→ links to payments
tasks               → polymorphic owner (member/project/campaign)
goals / objectives  → OKRs, hierarchical
projects            → with status, owners, key results
events              → coaching events, attendance
forms / submissions → intake, quarterly, homework, offboarding (schemaless JSONB)
team_members
roles / role_assignments
hires / hiring_pipeline
time_off
performance_reviews
sops / sop_versions
funnels / ads / ad_variants
kpi_definitions     → metric registry (NOT 427 columns)
kpi_snapshots       → daily/weekly time-series rows
audit_log           → every write, every actor
```

Two design choices that fix the Airtable pain directly:
1. **Forms are JSONB documents tied to a versioned form schema**, not 241-column tables. Quarterly forms can evolve without schema migrations and stay queryable.
2. **KPIs are time-series rows in `kpi_snapshots`**, not 427 columns on a wide table. Trend, cohort, and pivot become trivial SQL.

## 4. Module wireframes

### 4.1 Global shell

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Lab OS    [⌘K Search]      Sales  Members  Finance  Team  Ops  Analytics  👤 │
├──────────────────────────────────────────────────────────────────────────────┤
│  Today                                                                       │
│  ─────                                                                       │
│  • 4 calls scheduled (2 discovery, 1 enrollment, 1 coaching)                 │
│  • $12,450 in payments cleared overnight  (▲ 18% vs 7-day avg)               │
│  • 3 members flagged for churn risk        [Review →]                        │
│  • 7 tasks due today                                                         │
│                                                                              │
│  Pinned dashboards:  Sales Pipeline  ·  P&L MTD  ·  Member Health            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Sales — pipeline + call detail

```
┌─ Sales › Pipeline ───────────────────────────────────────────────────────────┐
│ Filters: Setter ▼  Source ▼  Date: Last 30d ▼      [+ Log Call]  [Export]    │
├──────────────────────────────────────────────────────────────────────────────┤
│  Discovery (38)     Strategy (21)     Enrollment (9)     Closed-Won (14)     │
│  ┌──────────────┐   ┌──────────────┐  ┌──────────────┐   ┌──────────────┐    │
│  │ J. Carter    │   │ M. Lee       │  │ S. Patel     │   │ R. Owens     │    │
│  │ FB Ad · IG   │   │ Referral     │  │ Webinar      │   │ $24k · MRR   │    │
│  │ Setter: Ana  │   │ ★★★★☆        │  │ Next: Tue 2p │   │ Joined 5/02  │    │
│  └──────────────┘   └──────────────┘  └──────────────┘   └──────────────┘    │
│                                                                              │
│  Conversion this period:  Disc→Strat 55%  ·  Strat→Enrol 43%  ·  Enrol→Won 78%│
└──────────────────────────────────────────────────────────────────────────────┘
```

```
┌─ Call · J. Carter · Discovery · 2026-05-04 ──────────────────────────────────┐
│ Lead score 72 ●●●○○   Source: FB Ad (Campaign 'Spring 90k')   Owner: Ana     │
├─────────────────────────────┬────────────────────────────────────────────────┤
│ Recording                   │  Outcome  ▼ Booked Strategy                    │
│ ▶ 00:00 / 32:14             │  Objection ▼ Price                             │
│ Transcript ▸                │  Intent    ★★★★☆                               │
│                             │  Notes (rich text) …                            │
│ Linked records              │  Next call: 2026-05-08 14:00 with Jess          │
│  • Stripe pending $4,800    │  ─────────────────────────────────────────────  │
│  • GHL opportunity #4421    │  History: 1st touch 4/12 · 3 emails · 1 SMS    │
└─────────────────────────────┴────────────────────────────────────────────────┘
```

### 4.3 Members — health + 360°

```
┌─ Members › M. Lee ───────────────────────────────────────────────────────────┐
│ Cohort: Spring '25 · Tier: Elite · CSM: Jess · NPS 9 · Health 82 ●●●●○        │
├──────────────────────────────────────────────────────────────────────────────┤
│ ┌─ Engagement (12 wk) ─────────┐ ┌─ Commitments ─────────────────────────┐  │
│ │ Calls:   ████████░░  8/10    │ │ Q2 focus: 3 listings/mo               │  │
│ │ Homework:████░░░░░░  2/6     │ │  · Apr ✓  May ✓  Jun ◌                │  │
│ │ Wins:    7 logged            │ │ Last commitment log: 2026-04-29       │  │
│ └──────────────────────────────┘ └───────────────────────────────────────┘  │
│                                                                              │
│ Tabs: Profile · Calls · Forms · Wins · Homework · Payments · Files · Notes   │
│                                                                              │
│ ▌ Recent activity                                                            │
│   • 04/29  Quarterly form submitted        [Open →]                          │
│   • 04/22  Coaching call w/ Jess (45m)     [Recording]                       │
│   • 04/15  Payment $1,200 cleared                                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 4.4 Finance — ledger + P&L

```
┌─ Finance › P&L · May 2026 (MTD) ─────────────────────────────────────────────┐
│  Revenue           $186,420   ▲ 12% YoY                                      │
│   ├ New sales      $112,800                                                  │
│   ├ Recurring      $ 71,420                                                  │
│   └ Other          $  2,200                                                  │
│  Cost of Delivery  $ 58,300                                                  │
│  Marketing         $ 41,000                                                  │
│  G&A               $ 22,500                                                  │
│  ─────────────────────────────                                               │
│  Net Income        $ 64,620   margin 34.7%                                   │
│                                                                              │
│  [Drill → Payments]  [Drill → Expenses]  [Compare to budget]   [Export CSV]  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 4.5 Analytics — the part Airtable can't do

```
┌─ Analytics › Cohort: enrollment month vs 12-mo retention ────────────────────┐
│         Mo+1  Mo+3  Mo+6  Mo+9  Mo+12                                        │
│ Jan '25 100%   94%   88%   80%   72%                                         │
│ Feb '25 100%   91%   85%   78%   —                                           │
│ Mar '25 100%   96%   90%   —     —                                           │
│ ...                                                                          │
│  Filters: Source ▼  Setter ▼  Tier ▼   Save view ·  Share ·  Schedule email  │
└──────────────────────────────────────────────────────────────────────────────┘
```

Backed by SQL like:
```sql
select date_trunc('month', e.started_at) as cohort,
       count(*) filter (where e.active_at_30d) / count(*)::float as r30,
       count(*) filter (where e.active_at_90d) / count(*)::float as r90
from enrollments e
where e.program_id = $1
group by 1 order by 1;
```
This single query replaces a dozen Airtable rollups.

### 4.6 Tasks / Projects / OKRs

```
┌─ Ops › Quarterly Focus · Q2 2026 ────────────────────────────────────────────┐
│ Objective: 100 active Elite members by end of Q2                             │
│  ├ KR1  Net new enrollments 35   [████████░░] 28/35     owner: Sales        │
│  ├ KR2  Churn ≤ 4%/mo            [██████████] 3.1%      owner: Success      │
│  └ KR3  NPS ≥ 60                 [███████░░░] 54        owner: Coaching     │
│                                                                              │
│ Linked projects (4)   Linked tasks (37)   At risk: 1   Blocked: 0           │
└──────────────────────────────────────────────────────────────────────────────┘
```

## 5. Phased delivery (what I'd actually build, in order)

| Phase | Weeks | Scope | Why first |
|---|---|---|---|
| 0 — Foundations | 2 | Auth, RBAC, audit log, schema migrations, CI, staging env | Non-negotiable plumbing |
| 1 — Sales Core | 4 | People, Calls, Pipeline, Stripe + Acuity sync, Setter dashboards | Fastest revenue impact; replaces Sales Call Results, Acuity, Setters, Payments |
| 2 — Finance | 3 | Payments ledger, Invoices, P&L, Expenses, refund/dunning | Closes the loop on revenue + makes reporting trustworthy |
| 3 — Members 360 | 4 | Member profile, Calls, Forms (JSONB), Commitments, Health score, Churn risk job | Replaces the 321-field Members table and the form sprawl |
| 4 — Ops & OKRs | 3 | Projects, Goals, Tasks, SOPs, Quarterly Focus, Discord/Slack notifications | Tasks already linked everywhere; needs to land before Analytics is meaningful |
| 5 — HR | 3 | Team, Roles, Hiring pipeline, Reviews, Time-off, Learning | Lower urgency — Airtable hurts least here |
| 6 — Marketing | 2 | Funnels, Ads, A/B Test Log, Scripts | Often lives in other tools; thin module |
| 7 — Analytics | 3 | KPI registry, snapshots job, dashboards, cohort/funnel/retention library | The headline feature; depends on clean data from 1–4 |
| 8 — Decommission | 2 | Two-way sync off, read-only Airtable archive, training | |

Total: ~26 weeks for one senior full-stack + one part-time analyst, or ~14 weeks for a pair.

## 6. Data migration

1. **Snapshot Airtable** via the API to versioned JSON in S3 (idempotent, replayable).
2. **Mapping layer** — one TypeScript file per Airtable table that maps fields → normalized columns; emit a CSV per target table.
3. **Backfill** into Postgres in dependency order (people → programs → enrollments → calls → payments).
4. **Dual-write window** for Sales + Finance: writes go to Postgres, a worker mirrors to Airtable for 4 weeks so Jess/team can verify side-by-side.
5. **Cutover** module by module; each module has its own go-live, never a big-bang.
6. **Archive** the Airtable base read-only.

## 7. Risks and mitigations

- **Schema discovery is incomplete.** 321/427-field tables hide undocumented business rules. → Phase 1 starts with a 1-week interview + audit pass before any code.
- **Integrations (GHL, Acuity, Stripe) have edge cases.** → Build them behind a typed adapter interface with replay logs; never call them inline from request handlers.
- **Adoption.** Airtable is loved because it's flexible. → Every module ships with an "Advanced grid" view (TanStack Table with column config, filters, CSV export) so power users don't feel downgraded.
- **Permissions regressions.** → Row-level security tests in CI; deny-by-default policies.

## 8. What this gets you that Airtable can't

- One SQL query answers "members from Setter X, Source Y, who paid more than $Z, still active at 90 days". Today this is impossible.
- Automated **churn risk** + **lead score** running on a schedule, written to the same DB the dashboards read.
- A **time-series KPI store** instead of 427 columns — every metric is plottable, comparable, alertable.
- **Audit log** of who changed what, when — required for finance and compliance.
- **Programmatic forms** (intake, quarterly, homework) that evolve without schema migrations.
- **Per-row permissions** so setters see their leads, coaches see their members, finance sees money.

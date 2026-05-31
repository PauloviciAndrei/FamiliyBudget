# Family Budget Manager — Design Spec

**Date:** 2026-05-31
**Context:** SSVV Exam Take-Home, Task 1 (Application Development, 300XP). This spec covers only the application; the testing tasks (2 & 3) reuse this app.

## Goal

Build a web app that helps a household manage and plan its budget. It must satisfy the Task 1 requirements:

- 3 CRUD entities
- 1 functionality that uses all 3 entities
- 1 functionality that generates a report on specific information
- MVC architecture

## Confirmed decisions

| Topic | Decision |
|---|---|
| Domain | Family Budget Manager |
| Backend | Node.js + Express (MVC), plain JavaScript |
| Database | SQLite (single file, no server) |
| ORM | Prisma |
| Frontend | React + Vite, plain JavaScript |
| UI library | MUI (Material UI) |
| Charts | Recharts |
| API style | REST (JSON) |
| Auth | None |
| Extra scope | Dashboard (current-month totals) + charts in report |
| Test tooling (Tasks 2–3) | Jest + Supertest (unit/integration), Playwright (GUI/web) |

## Architecture

Two apps communicating over a REST API. The Express backend holds all business logic (true MVC). React is the presentation layer only — no business logic in components.

```
client/ (React + Vite + MUI)
  pages -> api/ fetch wrappers -> HTTP JSON
                                     |
server/ (Express MVC)                v
  routes/ -> controllers/ -> services/ -> Prisma models -> SQLite
                          \-> Prisma models (simple CRUD) -> SQLite
```

Layer responsibilities:

- **routes/** — map URLs to controllers.
- **controllers/** — parse + validate request, call service or model, return JSON.
- **services/** — settlement math and report aggregation; no HTTP, unit-testable.
- **Prisma models** — data and DB access.
- **React** — UI only.

## Data model

Three entities, each with full CRUD.

### Member
- `id` (int, PK)
- `name` (string, required)
- `monthlyContribution` (float, default 0) — fixed amount put into the shared budget each month
- `createdAt` (datetime)

### Category
- `id` (int, PK)
- `name` (string, required)
- `type` (string enum: `INCOME` | `EXPENSE`)

### Transaction
- `id` (int, PK)
- `memberId` (int, FK → Member)
- `categoryId` (int, FK → Category)
- `amount` (float, > 0)
- `date` (datetime)
- `description` (string, optional)

Relationships: Member 1—* Transaction, Category 1—* Transaction.

A transaction's income/expense nature is **derived from its category's `type`** (not stored on the transaction) to avoid the two values drifting out of sync.

## Feature 1 — Monthly Settlement (uses all 3 entities)

Input: a Member + month + year.

Logic (in `services/settlement.js`):
1. Load that member's Transactions for the given month/year.
2. Group them by Category.
3. Compute `income` (sum of amounts whose category type is INCOME), `expenses` (sum of amounts whose category type is EXPENSE), and `net = monthlyContribution + income − expenses`.

Output: per-category breakdown + the net balance for that member. This is the all-three-entities requirement.

## Feature 2 — Monthly Household Report

Input: month + year (optional member filter).

Output (printable from browser):
- Household totals: income vs expenses vs net.
- Per-member breakdown.
- Per-category totals.
- Recharts: bar chart (income vs expense per member) and line chart (net over the last 6 months).

Logic lives in `services/report.js`.

## Dashboard (extra)

Landing page showing current-month totals (income, expenses, net, member count) plus a small chart. Uses the same aggregation service as the report.

## REST API

| Method | Route | Purpose |
|---|---|---|
| GET / POST | `/api/members` | list / create |
| GET / PUT / DELETE | `/api/members/:id` | read / update / delete |
| GET / POST | `/api/categories` | list / create |
| GET / PUT / DELETE | `/api/categories/:id` | read / update / delete |
| GET / POST | `/api/transactions` | list (filterable by member/category/month) / create |
| GET / PUT / DELETE | `/api/transactions/:id` | read / update / delete |
| GET | `/api/settlement?memberId=&month=&year=` | cross-entity feature |
| GET | `/api/reports/monthly?month=&year=` | report data |
| GET | `/api/dashboard?month=&year=` | dashboard totals |

## Folder structure

```
family-budget/
├── server/
│   ├── prisma/schema.prisma      # Member, Category, Transaction
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/             # settlement.js, report.js
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                    # Jest + Supertest (Tasks 2-3)
│   └── package.json
├── client/
│   ├── src/
│   │   ├── pages/                # Dashboard, Members, Categories, Transactions, Settlement, Report
│   │   ├── components/           # tables, forms
│   │   ├── api/
│   │   └── App.jsx
│   └── package.json
├── tests-e2e/                    # Playwright (Task 3)
└── README.md
```

## Error handling

- Controllers validate input (required fields, positive amounts, valid `type`) → `400` with message.
- Missing resource → `404`.
- Central Express error middleware → consistent `{ error }` JSON; `500` on unexpected errors.
- React surfaces errors via MUI snackbars/alerts.

## Testing strategy (sets up Tasks 2 & 3)

- **WBT / BBT (unit):** Jest on `services/settlement.js` and `services/report.js` (pure functions, easy branch coverage).
- **Integration:** Supertest hitting Express routes against a dedicated test SQLite database.
- **GUI / Web:** Playwright end-to-end flow — add member → add category → add transaction → view settlement → generate report.

## Requirement mapping

| Exam requirement | Delivered by |
|---|---|
| 3 CRUD entities | Member, Category, Transaction |
| Feature using all 3 | Monthly settlement |
| Report | Monthly household report (with charts) |
| MVC | Express routes / controllers / services / models |

## Out of scope (YAGNI)

- Authentication / multi-household.
- Server-side PDF generation (browser print is enough).
- Real-time updates, caching, Docker.

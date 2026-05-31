# Family Budget Manager

SSVV Exam Take-Home — Task 1 (Application Development).

Manage a household budget: members, categories, and transactions, with a monthly
member settlement (cross-entity feature) and a monthly household report with charts.

## Architecture (MVC)

- **Backend** (`server/`): Node.js + Express + Prisma + SQLite.
  - `routes/` → `controllers/` → `services/` → Prisma models → SQLite.
  - Business logic (settlement, report) lives in `services/` and is unit-tested.
- **Frontend** (`client/`): React + Vite + MUI + Recharts (presentation only).

## Entities (CRUD)

- **Member** (name, monthly contribution)
- **Category** (name, type: INCOME/EXPENSE)
- **Transaction** (member, category, amount, date, description)

## Features

- **Monthly settlement** (uses all 3 entities): per-category breakdown + net for a member/month.
- **Monthly report**: household totals, per-member and per-category breakdowns, charts.
- **Dashboard**: current-month totals.

## Run it

### Backend

```bash
cd server
npm install
npx prisma db push
npm run seed     # optional sample data
npm run dev      # http://localhost:4000
```

### Frontend

```bash
cd client
npm install
npm run dev      # http://localhost:5173
```

## Tests

- Backend unit + integration (Jest + Supertest): `cd server && npm test`
- End-to-end (Playwright): start both servers, then `cd tests-e2e && npx playwright test`

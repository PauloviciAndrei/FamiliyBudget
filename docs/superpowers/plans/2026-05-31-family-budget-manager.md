# Family Budget Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Family Budget Manager web app (3 CRUD entities + a cross-entity settlement feature + a monthly report with charts) that satisfies SSVV Exam Task 1.

**Architecture:** Two apps. An Express backend in `server/` follows MVC (routes → controllers → services → Prisma models → SQLite). A React frontend in `client/` (Vite + MUI + Recharts) is the presentation layer and talks to the backend over a REST/JSON API. All business logic lives in backend services so it is unit-testable.

**Tech Stack:** Node.js, Express, Prisma, SQLite, Jest, Supertest (backend); React, Vite, MUI, Recharts (frontend); Playwright (e2e).

---

## File Structure

```
family-budget/
├── server/
│   ├── prisma/schema.prisma          # Member, Category, Transaction models
│   ├── src/
│   │   ├── prisma.js                 # shared PrismaClient instance
│   │   ├── app.js                    # Express app (no listen) — importable by tests
│   │   ├── server.js                 # starts app.listen
│   │   ├── middleware/errorHandler.js
│   │   ├── controllers/
│   │   │   ├── memberController.js
│   │   │   ├── categoryController.js
│   │   │   ├── transactionController.js
│   │   │   ├── settlementController.js
│   │   │   ├── reportController.js
│   │   │   └── dashboardController.js
│   │   ├── services/
│   │   │   ├── settlementService.js  # cross-entity logic (pure, unit-tested)
│   │   │   └── reportService.js      # report + dashboard aggregation (pure)
│   │   └── routes/
│   │       ├── index.js              # mounts all routers
│   │       ├── memberRoutes.js
│   │       ├── categoryRoutes.js
│   │       ├── transactionRoutes.js
│   │       └── analyticsRoutes.js    # settlement, reports, dashboard
│   ├── prisma/seed.js                # sample data for the demo
│   ├── tests/
│   │   ├── setup.js                  # points Prisma at test DB, resets tables
│   │   ├── settlementService.test.js # WBT/BBT unit tests
│   │   ├── reportService.test.js     # WBT/BBT unit tests
│   │   ├── members.test.js           # integration (Supertest)
│   │   ├── categories.test.js        # integration
│   │   ├── transactions.test.js      # integration
│   │   └── analytics.test.js         # integration (settlement/report/dashboard)
│   ├── jest.config.js
│   ├── .env
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/client.js             # fetch wrapper + resource helpers
│   │   ├── components/
│   │   │   ├── Layout.jsx            # nav + routed content
│   │   │   └── ConfirmDialog.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── MembersPage.jsx
│   │   │   ├── CategoriesPage.jsx
│   │   │   ├── TransactionsPage.jsx
│   │   │   ├── SettlementPage.jsx
│   │   │   └── ReportPage.jsx
│   │   ├── App.jsx                   # routes
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── tests-e2e/
│   ├── budget.spec.js                # Playwright end-to-end
│   └── playwright.config.js
└── README.md
```

---

## Task 1: Backend scaffold + Express app

**Files:**
- Create: `server/package.json`, `server/.env`, `server/.gitignore`
- Create: `server/src/app.js`, `server/src/server.js`, `server/src/middleware/errorHandler.js`

- [ ] **Step 1: Initialize the backend package and install dependencies**

Run from `family-budget/server`:

```bash
npm init -y
npm install express cors
npm install -D prisma jest supertest
npm install @prisma/client
npx prisma init --datasource-provider sqlite
```

- [ ] **Step 2: Set the `.env` database URL**

Replace `server/.env` contents with:

```
DATABASE_URL="file:./dev.db"
PORT=4000
```

- [ ] **Step 3: Create `server/.gitignore`**

```
node_modules/
dev.db
test.db
*.db-journal
.env
```

- [ ] **Step 4: Add scripts to `server/package.json`**

Set the `"scripts"` block to:

```json
{
  "scripts": {
    "dev": "node src/server.js",
    "start": "node src/server.js",
    "test": "jest --runInBand",
    "seed": "node prisma/seed.js",
    "db:push": "prisma db push"
  }
}
```

- [ ] **Step 5: Create the error-handling middleware**

`server/src/middleware/errorHandler.js`:

```js
function notFound(req, res, next) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Internal server error" });
}

module.exports = { notFound, errorHandler };
```

- [ ] **Step 6: Create the Express app (no listen — importable by tests)**

`server/src/app.js`:

```js
const express = require("express");
const cors = require("cors");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/api", routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
```

- [ ] **Step 7: Create the server entry point**

`server/src/server.js`:

```js
const createApp = require("./app");

const port = process.env.PORT || 4000;
const app = createApp();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
```

- [ ] **Step 8: Create a temporary empty router so the app boots**

`server/src/routes/index.js`:

```js
const express = require("express");
const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));

module.exports = router;
```

- [ ] **Step 9: Verify the app boots**

Run: `node src/server.js`
Expected: prints `API listening on http://localhost:4000`. Stop it with Ctrl+C.

- [ ] **Step 10: Commit**

```bash
git add server/
git commit -m "feat: scaffold Express backend with health route"
```

---

## Task 2: Prisma schema + shared client

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/src/prisma.js`

- [ ] **Step 1: Define the schema**

Replace `server/prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Member {
  id                  Int           @id @default(autoincrement())
  name                String
  monthlyContribution Float         @default(0)
  createdAt           DateTime      @default(now())
  transactions        Transaction[]
}

model Category {
  id           Int           @id @default(autoincrement())
  name         String
  type         String // "INCOME" | "EXPENSE"
  transactions Transaction[]
}

model Transaction {
  id          Int      @id @default(autoincrement())
  amount      Float
  date        DateTime @default(now())
  description String?
  memberId    Int
  categoryId  Int
  member      Member   @relation(fields: [memberId], references: [id], onDelete: Cascade)
  category    Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
}
```

- [ ] **Step 2: Create the database and generate the client**

Run from `server/`: `npx prisma db push`
Expected: creates `dev.db` and generates the Prisma client; prints "Your database is now in sync".

- [ ] **Step 3: Create the shared Prisma client module**

`server/src/prisma.js`:

```js
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

module.exports = prisma;
```

- [ ] **Step 4: Commit**

```bash
git add server/prisma/schema.prisma server/src/prisma.js
git commit -m "feat: add Prisma schema for Member, Category, Transaction"
```

---

## Task 3: Test harness (Jest + test database)

**Files:**
- Create: `server/jest.config.js`, `server/tests/setup.js`

- [ ] **Step 1: Create the Jest config**

`server/jest.config.js`:

```js
module.exports = {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
  globalSetup: "<rootDir>/tests/globalSetup.js",
};
```

- [ ] **Step 2: Create the global setup that builds the test DB**

`server/tests/globalSetup.js`:

```js
const { execSync } = require("child_process");

module.exports = async () => {
  process.env.DATABASE_URL = "file:./test.db";
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
  });
};
```

- [ ] **Step 3: Create the per-test setup that resets tables**

`server/tests/setup.js`:

```js
process.env.DATABASE_URL = "file:./test.db";
const prisma = require("../src/prisma");

beforeEach(async () => {
  await prisma.transaction.deleteMany();
  await prisma.category.deleteMany();
  await prisma.member.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

- [ ] **Step 4: Add a temporary sanity test**

`server/tests/sanity.test.js`:

```js
const prisma = require("../src/prisma");

test("test database is reachable and empty", async () => {
  const count = await prisma.member.count();
  expect(count).toBe(0);
});
```

- [ ] **Step 5: Run the test**

Run from `server/`: `npm test`
Expected: PASS for `sanity.test.js`.

- [ ] **Step 6: Delete the sanity test and commit**

```bash
rm tests/sanity.test.js
git add server/jest.config.js server/tests/setup.js server/tests/globalSetup.js
git commit -m "test: add Jest harness with isolated test database"
```

---

## Task 4: Member CRUD (integration-tested)

**Files:**
- Create: `server/src/controllers/memberController.js`, `server/src/routes/memberRoutes.js`, `server/tests/members.test.js`
- Modify: `server/src/routes/index.js`

- [ ] **Step 1: Write the failing integration test**

`server/tests/members.test.js`:

```js
const request = require("supertest");
const createApp = require("../src/app");

const app = createApp();

test("creates and lists a member", async () => {
  const create = await request(app)
    .post("/api/members")
    .send({ name: "Alice", monthlyContribution: 1000 });
  expect(create.status).toBe(201);
  expect(create.body).toMatchObject({ name: "Alice", monthlyContribution: 1000 });

  const list = await request(app).get("/api/members");
  expect(list.status).toBe(200);
  expect(list.body).toHaveLength(1);
});

test("rejects a member with no name", async () => {
  const res = await request(app).post("/api/members").send({ monthlyContribution: 10 });
  expect(res.status).toBe(400);
});

test("updates and deletes a member", async () => {
  const created = (await request(app).post("/api/members").send({ name: "Bob" })).body;

  const updated = await request(app)
    .put(`/api/members/${created.id}`)
    .send({ name: "Bobby", monthlyContribution: 50 });
  expect(updated.status).toBe(200);
  expect(updated.body.name).toBe("Bobby");

  const del = await request(app).delete(`/api/members/${created.id}`);
  expect(del.status).toBe(204);

  const missing = await request(app).get(`/api/members/${created.id}`);
  expect(missing.status).toBe(404);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- members`
Expected: FAIL (routes return 404, no controller yet).

- [ ] **Step 3: Implement the controller**

`server/src/controllers/memberController.js`:

```js
const prisma = require("../prisma");

function parseMemberBody(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    const err = new Error("Member name is required");
    err.status = 400;
    throw err;
  }
  const monthlyContribution = Number(body.monthlyContribution) || 0;
  if (monthlyContribution < 0) {
    const err = new Error("monthlyContribution cannot be negative");
    err.status = 400;
    throw err;
  }
  return { name, monthlyContribution };
}

async function findMemberOr404(id) {
  const member = await prisma.member.findUnique({ where: { id: Number(id) } });
  if (!member) {
    const err = new Error("Member not found");
    err.status = 404;
    throw err;
  }
  return member;
}

exports.list = async (req, res) => {
  const members = await prisma.member.findMany({ orderBy: { id: "asc" } });
  res.json(members);
};

exports.get = async (req, res) => {
  const member = await findMemberOr404(req.params.id);
  res.json(member);
};

exports.create = async (req, res) => {
  const data = parseMemberBody(req.body);
  const member = await prisma.member.create({ data });
  res.status(201).json(member);
};

exports.update = async (req, res) => {
  await findMemberOr404(req.params.id);
  const data = parseMemberBody(req.body);
  const member = await prisma.member.update({ where: { id: Number(req.params.id) }, data });
  res.json(member);
};

exports.remove = async (req, res) => {
  await findMemberOr404(req.params.id);
  await prisma.member.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};
```

- [ ] **Step 4: Implement the routes**

`server/src/routes/memberRoutes.js`:

```js
const express = require("express");
const c = require("../controllers/memberController");

const router = express.Router();

router.get("/", asyncWrap(c.list));
router.get("/:id", asyncWrap(c.get));
router.post("/", asyncWrap(c.create));
router.put("/:id", asyncWrap(c.update));
router.delete("/:id", asyncWrap(c.remove));

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = router;
```

- [ ] **Step 5: Mount the router**

Replace `server/src/routes/index.js` with:

```js
const express = require("express");
const memberRoutes = require("./memberRoutes");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/members", memberRoutes);

module.exports = router;
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm test -- members`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add server/src/controllers/memberController.js server/src/routes/memberRoutes.js server/src/routes/index.js server/tests/members.test.js
git commit -m "feat: add Member CRUD endpoints"
```

---

## Task 5: Category CRUD (integration-tested)

**Files:**
- Create: `server/src/controllers/categoryController.js`, `server/src/routes/categoryRoutes.js`, `server/tests/categories.test.js`
- Modify: `server/src/routes/index.js`

- [ ] **Step 1: Write the failing integration test**

`server/tests/categories.test.js`:

```js
const request = require("supertest");
const createApp = require("../src/app");

const app = createApp();

test("creates and lists a category", async () => {
  const res = await request(app)
    .post("/api/categories")
    .send({ name: "Salary", type: "INCOME" });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ name: "Salary", type: "INCOME" });

  const list = await request(app).get("/api/categories");
  expect(list.body).toHaveLength(1);
});

test("rejects an invalid category type", async () => {
  const res = await request(app)
    .post("/api/categories")
    .send({ name: "Bad", type: "MAYBE" });
  expect(res.status).toBe(400);
});

test("updates and deletes a category", async () => {
  const created = (
    await request(app).post("/api/categories").send({ name: "Rent", type: "EXPENSE" })
  ).body;

  const updated = await request(app)
    .put(`/api/categories/${created.id}`)
    .send({ name: "Housing", type: "EXPENSE" });
  expect(updated.body.name).toBe("Housing");

  const del = await request(app).delete(`/api/categories/${created.id}`);
  expect(del.status).toBe(204);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- categories`
Expected: FAIL (404, no controller).

- [ ] **Step 3: Implement the controller**

`server/src/controllers/categoryController.js`:

```js
const prisma = require("../prisma");

const TYPES = ["INCOME", "EXPENSE"];

function parseCategoryBody(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    const err = new Error("Category name is required");
    err.status = 400;
    throw err;
  }
  if (!TYPES.includes(body.type)) {
    const err = new Error("Category type must be INCOME or EXPENSE");
    err.status = 400;
    throw err;
  }
  return { name, type: body.type };
}

async function findCategoryOr404(id) {
  const category = await prisma.category.findUnique({ where: { id: Number(id) } });
  if (!category) {
    const err = new Error("Category not found");
    err.status = 404;
    throw err;
  }
  return category;
}

exports.list = async (req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { id: "asc" } }));
};

exports.get = async (req, res) => {
  res.json(await findCategoryOr404(req.params.id));
};

exports.create = async (req, res) => {
  const data = parseCategoryBody(req.body);
  res.status(201).json(await prisma.category.create({ data }));
};

exports.update = async (req, res) => {
  await findCategoryOr404(req.params.id);
  const data = parseCategoryBody(req.body);
  res.json(await prisma.category.update({ where: { id: Number(req.params.id) }, data }));
};

exports.remove = async (req, res) => {
  await findCategoryOr404(req.params.id);
  await prisma.category.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};
```

- [ ] **Step 4: Implement the routes**

`server/src/routes/categoryRoutes.js`:

```js
const express = require("express");
const c = require("../controllers/categoryController");

const router = express.Router();

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/", asyncWrap(c.list));
router.get("/:id", asyncWrap(c.get));
router.post("/", asyncWrap(c.create));
router.put("/:id", asyncWrap(c.update));
router.delete("/:id", asyncWrap(c.remove));

module.exports = router;
```

- [ ] **Step 5: Mount the router**

In `server/src/routes/index.js`, add the import and mount line so the file reads:

```js
const express = require("express");
const memberRoutes = require("./memberRoutes");
const categoryRoutes = require("./categoryRoutes");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/members", memberRoutes);
router.use("/categories", categoryRoutes);

module.exports = router;
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm test -- categories`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add server/src/controllers/categoryController.js server/src/routes/categoryRoutes.js server/src/routes/index.js server/tests/categories.test.js
git commit -m "feat: add Category CRUD endpoints"
```

---

## Task 6: Transaction CRUD (integration-tested)

**Files:**
- Create: `server/src/controllers/transactionController.js`, `server/src/routes/transactionRoutes.js`, `server/tests/transactions.test.js`
- Modify: `server/src/routes/index.js`

- [ ] **Step 1: Write the failing integration test**

`server/tests/transactions.test.js`:

```js
const request = require("supertest");
const createApp = require("../src/app");

const app = createApp();

async function seedMemberAndCategory() {
  const member = (await request(app).post("/api/members").send({ name: "Alice" })).body;
  const category = (
    await request(app).post("/api/categories").send({ name: "Salary", type: "INCOME" })
  ).body;
  return { member, category };
}

test("creates a transaction and lists it with relations", async () => {
  const { member, category } = await seedMemberAndCategory();

  const res = await request(app).post("/api/transactions").send({
    memberId: member.id,
    categoryId: category.id,
    amount: 500,
    date: "2026-01-15",
    description: "January pay",
  });
  expect(res.status).toBe(201);
  expect(res.body.amount).toBe(500);

  const list = await request(app).get("/api/transactions");
  expect(list.body).toHaveLength(1);
  expect(list.body[0].category.type).toBe("INCOME");
});

test("rejects a non-positive amount", async () => {
  const { member, category } = await seedMemberAndCategory();
  const res = await request(app)
    .post("/api/transactions")
    .send({ memberId: member.id, categoryId: category.id, amount: 0 });
  expect(res.status).toBe(400);
});

test("rejects a transaction referencing a missing member", async () => {
  const { category } = await seedMemberAndCategory();
  const res = await request(app)
    .post("/api/transactions")
    .send({ memberId: 99999, categoryId: category.id, amount: 10 });
  expect(res.status).toBe(400);
});

test("filters transactions by member", async () => {
  const { member, category } = await seedMemberAndCategory();
  await request(app)
    .post("/api/transactions")
    .send({ memberId: member.id, categoryId: category.id, amount: 10 });

  const res = await request(app).get(`/api/transactions?memberId=${member.id}`);
  expect(res.body).toHaveLength(1);

  const none = await request(app).get(`/api/transactions?memberId=88888`);
  expect(none.body).toHaveLength(0);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- transactions`
Expected: FAIL (404, no controller).

- [ ] **Step 3: Implement the controller**

`server/src/controllers/transactionController.js`:

```js
const prisma = require("../prisma");

async function parseTransactionBody(body) {
  const memberId = Number(body.memberId);
  const categoryId = Number(body.categoryId);
  const amount = Number(body.amount);

  if (!amount || amount <= 0) {
    const err = new Error("amount must be a positive number");
    err.status = 400;
    throw err;
  }

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) {
    const err = new Error("memberId does not reference an existing member");
    err.status = 400;
    throw err;
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    const err = new Error("categoryId does not reference an existing category");
    err.status = 400;
    throw err;
  }

  return {
    memberId,
    categoryId,
    amount,
    description: typeof body.description === "string" ? body.description : null,
    date: body.date ? new Date(body.date) : new Date(),
  };
}

async function findTransactionOr404(id) {
  const tx = await prisma.transaction.findUnique({
    where: { id: Number(id) },
    include: { member: true, category: true },
  });
  if (!tx) {
    const err = new Error("Transaction not found");
    err.status = 404;
    throw err;
  }
  return tx;
}

exports.list = async (req, res) => {
  const where = {};
  if (req.query.memberId) where.memberId = Number(req.query.memberId);
  if (req.query.categoryId) where.categoryId = Number(req.query.categoryId);

  const transactions = await prisma.transaction.findMany({
    where,
    include: { member: true, category: true },
    orderBy: { date: "desc" },
  });
  res.json(transactions);
};

exports.get = async (req, res) => {
  res.json(await findTransactionOr404(req.params.id));
};

exports.create = async (req, res) => {
  const data = await parseTransactionBody(req.body);
  const tx = await prisma.transaction.create({
    data,
    include: { member: true, category: true },
  });
  res.status(201).json(tx);
};

exports.update = async (req, res) => {
  await findTransactionOr404(req.params.id);
  const data = await parseTransactionBody(req.body);
  const tx = await prisma.transaction.update({
    where: { id: Number(req.params.id) },
    data,
    include: { member: true, category: true },
  });
  res.json(tx);
};

exports.remove = async (req, res) => {
  await findTransactionOr404(req.params.id);
  await prisma.transaction.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};
```

- [ ] **Step 4: Implement the routes**

`server/src/routes/transactionRoutes.js`:

```js
const express = require("express");
const c = require("../controllers/transactionController");

const router = express.Router();

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/", asyncWrap(c.list));
router.get("/:id", asyncWrap(c.get));
router.post("/", asyncWrap(c.create));
router.put("/:id", asyncWrap(c.update));
router.delete("/:id", asyncWrap(c.remove));

module.exports = router;
```

- [ ] **Step 5: Mount the router**

Update `server/src/routes/index.js` to:

```js
const express = require("express");
const memberRoutes = require("./memberRoutes");
const categoryRoutes = require("./categoryRoutes");
const transactionRoutes = require("./transactionRoutes");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/members", memberRoutes);
router.use("/categories", categoryRoutes);
router.use("/transactions", transactionRoutes);

module.exports = router;
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm test -- transactions`
Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
git add server/src/controllers/transactionController.js server/src/routes/transactionRoutes.js server/src/routes/index.js server/tests/transactions.test.js
git commit -m "feat: add Transaction CRUD endpoints with filtering"
```

---

## Task 7: Settlement service (cross-entity, unit-tested)

This is the "feature that uses all 3 entities". The logic is a pure function over plain data so it can be unit-tested (WBT/BBT) without a database.

**Files:**
- Create: `server/src/services/settlementService.js`, `server/tests/settlementService.test.js`

- [ ] **Step 1: Write the failing unit test**

`server/tests/settlementService.test.js`:

```js
const { computeSettlement } = require("../src/services/settlementService");

const member = { id: 1, name: "Alice", monthlyContribution: 1000 };

const transactions = [
  { amount: 500, category: { id: 10, name: "Salary", type: "INCOME" } },
  { amount: 200, category: { id: 20, name: "Groceries", type: "EXPENSE" } },
  { amount: 50, category: { id: 20, name: "Groceries", type: "EXPENSE" } },
];

test("totals income and expenses and computes net", () => {
  const result = computeSettlement(member, transactions);
  expect(result.income).toBe(500);
  expect(result.expenses).toBe(250);
  expect(result.net).toBe(1000 + 500 - 250);
});

test("groups amounts by category", () => {
  const result = computeSettlement(member, transactions);
  const groceries = result.byCategory.find((c) => c.categoryName === "Groceries");
  expect(groceries.total).toBe(250);
  expect(groceries.type).toBe("EXPENSE");
});

test("handles a member with no transactions", () => {
  const result = computeSettlement(member, []);
  expect(result.income).toBe(0);
  expect(result.expenses).toBe(0);
  expect(result.net).toBe(1000);
  expect(result.byCategory).toEqual([]);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- settlementService`
Expected: FAIL ("computeSettlement is not a function").

- [ ] **Step 3: Implement the service**

`server/src/services/settlementService.js`:

```js
function computeSettlement(member, transactions) {
  const groups = new Map();
  let income = 0;
  let expenses = 0;

  for (const tx of transactions) {
    const { type, id, name } = tx.category;
    if (type === "INCOME") income += tx.amount;
    else if (type === "EXPENSE") expenses += tx.amount;

    if (!groups.has(id)) {
      groups.set(id, { categoryId: id, categoryName: name, type, total: 0 });
    }
    groups.get(id).total += tx.amount;
  }

  const monthlyContribution = member.monthlyContribution || 0;

  return {
    memberId: member.id,
    memberName: member.name,
    monthlyContribution,
    income,
    expenses,
    net: monthlyContribution + income - expenses,
    byCategory: Array.from(groups.values()),
  };
}

module.exports = { computeSettlement };
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- settlementService`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/services/settlementService.js server/tests/settlementService.test.js
git commit -m "feat: add settlement service (cross-entity logic)"
```

---

## Task 8: Report + dashboard service (unit-tested)

**Files:**
- Create: `server/src/services/reportService.js`, `server/tests/reportService.test.js`

- [ ] **Step 1: Write the failing unit test**

`server/tests/reportService.test.js`:

```js
const { buildMonthlyReport } = require("../src/services/reportService");

const members = [
  { id: 1, name: "Alice", monthlyContribution: 1000 },
  { id: 2, name: "Bob", monthlyContribution: 500 },
];

const transactions = [
  { memberId: 1, amount: 500, category: { id: 10, name: "Salary", type: "INCOME" } },
  { memberId: 1, amount: 200, category: { id: 20, name: "Rent", type: "EXPENSE" } },
  { memberId: 2, amount: 100, category: { id: 20, name: "Rent", type: "EXPENSE" } },
];

test("computes household totals", () => {
  const report = buildMonthlyReport(members, transactions);
  expect(report.totals.income).toBe(500);
  expect(report.totals.expenses).toBe(300);
  expect(report.totals.net).toBe(500 - 300);
});

test("computes a per-member breakdown including contribution", () => {
  const report = buildMonthlyReport(members, transactions);
  const alice = report.byMember.find((m) => m.memberId === 1);
  expect(alice.income).toBe(500);
  expect(alice.expenses).toBe(200);
  expect(alice.net).toBe(1000 + 500 - 200);
});

test("computes per-category totals", () => {
  const report = buildMonthlyReport(members, transactions);
  const rent = report.byCategory.find((c) => c.categoryName === "Rent");
  expect(rent.total).toBe(300);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- reportService`
Expected: FAIL ("buildMonthlyReport is not a function").

- [ ] **Step 3: Implement the service**

`server/src/services/reportService.js`:

```js
const { computeSettlement } = require("./settlementService");

function buildMonthlyReport(members, transactions) {
  let income = 0;
  let expenses = 0;
  const categoryGroups = new Map();

  for (const tx of transactions) {
    const { type, id, name } = tx.category;
    if (type === "INCOME") income += tx.amount;
    else if (type === "EXPENSE") expenses += tx.amount;

    if (!categoryGroups.has(id)) {
      categoryGroups.set(id, { categoryId: id, categoryName: name, type, total: 0 });
    }
    categoryGroups.get(id).total += tx.amount;
  }

  const byMember = members.map((member) => {
    const memberTx = transactions.filter((t) => t.memberId === member.id);
    const settlement = computeSettlement(member, memberTx);
    return {
      memberId: member.id,
      memberName: member.name,
      monthlyContribution: settlement.monthlyContribution,
      income: settlement.income,
      expenses: settlement.expenses,
      net: settlement.net,
    };
  });

  return {
    totals: { income, expenses, net: income - expenses },
    byMember,
    byCategory: Array.from(categoryGroups.values()),
  };
}

module.exports = { buildMonthlyReport };
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test -- reportService`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/services/reportService.js server/tests/reportService.test.js
git commit -m "feat: add monthly report aggregation service"
```

---

## Task 9: Analytics endpoints (settlement, report, dashboard)

Wire the services to HTTP, including month/year filtering of transactions.

**Files:**
- Create: `server/src/controllers/settlementController.js`, `server/src/controllers/reportController.js`, `server/src/controllers/dashboardController.js`, `server/src/routes/analyticsRoutes.js`, `server/tests/analytics.test.js`
- Modify: `server/src/routes/index.js`

- [ ] **Step 1: Write the failing integration test**

`server/tests/analytics.test.js`:

```js
const request = require("supertest");
const createApp = require("../src/app");

const app = createApp();

async function seed() {
  const alice = (
    await request(app).post("/api/members").send({ name: "Alice", monthlyContribution: 1000 })
  ).body;
  const salary = (
    await request(app).post("/api/categories").send({ name: "Salary", type: "INCOME" })
  ).body;
  const rent = (
    await request(app).post("/api/categories").send({ name: "Rent", type: "EXPENSE" })
  ).body;

  await request(app).post("/api/transactions").send({
    memberId: alice.id,
    categoryId: salary.id,
    amount: 500,
    date: "2026-01-10",
  });
  await request(app).post("/api/transactions").send({
    memberId: alice.id,
    categoryId: rent.id,
    amount: 200,
    date: "2026-01-20",
  });
  await request(app).post("/api/transactions").send({
    memberId: alice.id,
    categoryId: rent.id,
    amount: 999,
    date: "2026-02-05",
  });

  return { alice };
}

test("settlement endpoint scopes to member and month", async () => {
  const { alice } = await seed();
  const res = await request(app).get(
    `/api/settlement?memberId=${alice.id}&month=1&year=2026`
  );
  expect(res.status).toBe(200);
  expect(res.body.income).toBe(500);
  expect(res.body.expenses).toBe(200);
  expect(res.body.net).toBe(1000 + 500 - 200);
});

test("settlement endpoint requires memberId", async () => {
  await seed();
  const res = await request(app).get(`/api/settlement?month=1&year=2026`);
  expect(res.status).toBe(400);
});

test("monthly report endpoint aggregates the household for a month", async () => {
  await seed();
  const res = await request(app).get(`/api/reports/monthly?month=1&year=2026`);
  expect(res.status).toBe(200);
  expect(res.body.totals.income).toBe(500);
  expect(res.body.totals.expenses).toBe(200);
  expect(res.body.byMember).toHaveLength(1);
});

test("dashboard endpoint returns totals and member count", async () => {
  await seed();
  const res = await request(app).get(`/api/dashboard?month=1&year=2026`);
  expect(res.status).toBe(200);
  expect(res.body.memberCount).toBe(1);
  expect(res.body.totals.expenses).toBe(200);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test -- analytics`
Expected: FAIL (404, no analytics routes).

- [ ] **Step 3: Create a shared month-range helper**

`server/src/services/dateRange.js`:

```js
function monthRange(month, year) {
  const m = Number(month);
  const y = Number(year);
  if (!m || !y || m < 1 || m > 12) {
    const err = new Error("Valid month (1-12) and year are required");
    err.status = 400;
    throw err;
  }
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return { start, end };
}

module.exports = { monthRange };
```

- [ ] **Step 4: Implement the settlement controller**

`server/src/controllers/settlementController.js`:

```js
const prisma = require("../prisma");
const { computeSettlement } = require("../services/settlementService");
const { monthRange } = require("../services/dateRange");

exports.get = async (req, res) => {
  const memberId = Number(req.query.memberId);
  if (!memberId) {
    const err = new Error("memberId is required");
    err.status = 400;
    throw err;
  }

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) {
    const err = new Error("Member not found");
    err.status = 404;
    throw err;
  }

  const { start, end } = monthRange(req.query.month, req.query.year);
  const transactions = await prisma.transaction.findMany({
    where: { memberId, date: { gte: start, lt: end } },
    include: { category: true },
  });

  res.json(computeSettlement(member, transactions));
};
```

- [ ] **Step 5: Implement the report controller**

`server/src/controllers/reportController.js`:

```js
const prisma = require("../prisma");
const { buildMonthlyReport } = require("../services/reportService");
const { monthRange } = require("../services/dateRange");

exports.monthly = async (req, res) => {
  const { start, end } = monthRange(req.query.month, req.query.year);

  const members = await prisma.member.findMany({ orderBy: { id: "asc" } });
  const transactions = await prisma.transaction.findMany({
    where: { date: { gte: start, lt: end } },
    include: { category: true },
  });

  res.json(buildMonthlyReport(members, transactions));
};
```

- [ ] **Step 6: Implement the dashboard controller**

`server/src/controllers/dashboardController.js`:

```js
const prisma = require("../prisma");
const { buildMonthlyReport } = require("../services/reportService");
const { monthRange } = require("../services/dateRange");

exports.get = async (req, res) => {
  const now = new Date();
  const month = req.query.month || now.getUTCMonth() + 1;
  const year = req.query.year || now.getUTCFullYear();
  const { start, end } = monthRange(month, year);

  const members = await prisma.member.findMany();
  const transactions = await prisma.transaction.findMany({
    where: { date: { gte: start, lt: end } },
    include: { category: true },
  });

  const report = buildMonthlyReport(members, transactions);
  res.json({
    month: Number(month),
    year: Number(year),
    memberCount: members.length,
    totals: report.totals,
    byMember: report.byMember,
    byCategory: report.byCategory,
  });
};
```

- [ ] **Step 7: Implement the analytics routes**

`server/src/routes/analyticsRoutes.js`:

```js
const express = require("express");
const settlement = require("../controllers/settlementController");
const report = require("../controllers/reportController");
const dashboard = require("../controllers/dashboardController");

const router = express.Router();

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/settlement", asyncWrap(settlement.get));
router.get("/reports/monthly", asyncWrap(report.monthly));
router.get("/dashboard", asyncWrap(dashboard.get));

module.exports = router;
```

- [ ] **Step 8: Mount the analytics routes**

Update `server/src/routes/index.js` to:

```js
const express = require("express");
const memberRoutes = require("./memberRoutes");
const categoryRoutes = require("./categoryRoutes");
const transactionRoutes = require("./transactionRoutes");
const analyticsRoutes = require("./analyticsRoutes");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/members", memberRoutes);
router.use("/categories", categoryRoutes);
router.use("/transactions", transactionRoutes);
router.use("/", analyticsRoutes);

module.exports = router;
```

- [ ] **Step 9: Run the test to verify it passes**

Run: `npm test -- analytics`
Expected: PASS (4 tests).

- [ ] **Step 10: Run the full backend suite**

Run: `npm test`
Expected: ALL pass (members, categories, transactions, settlementService, reportService, analytics).

- [ ] **Step 11: Commit**

```bash
git add server/src/controllers/settlementController.js server/src/controllers/reportController.js server/src/controllers/dashboardController.js server/src/services/dateRange.js server/src/routes/analyticsRoutes.js server/src/routes/index.js server/tests/analytics.test.js
git commit -m "feat: add settlement, report, and dashboard endpoints"
```

---

## Task 10: Seed script

**Files:**
- Create: `server/prisma/seed.js`

- [ ] **Step 1: Write the seed script**

`server/prisma/seed.js`:

```js
const prisma = require("../src/prisma");

async function main() {
  await prisma.transaction.deleteMany();
  await prisma.category.deleteMany();
  await prisma.member.deleteMany();

  const alice = await prisma.member.create({
    data: { name: "Alice", monthlyContribution: 1000 },
  });
  const bob = await prisma.member.create({
    data: { name: "Bob", monthlyContribution: 800 },
  });

  const salary = await prisma.category.create({ data: { name: "Salary", type: "INCOME" } });
  const rent = await prisma.category.create({ data: { name: "Rent", type: "EXPENSE" } });
  const groceries = await prisma.category.create({
    data: { name: "Groceries", type: "EXPENSE" },
  });

  await prisma.transaction.createMany({
    data: [
      { memberId: alice.id, categoryId: salary.id, amount: 600, date: new Date("2026-01-05") },
      { memberId: alice.id, categoryId: rent.id, amount: 300, date: new Date("2026-01-10") },
      { memberId: bob.id, categoryId: groceries.id, amount: 150, date: new Date("2026-01-12") },
      { memberId: bob.id, categoryId: salary.id, amount: 400, date: new Date("2026-01-20") },
    ],
  });

  console.log("Seeded sample data.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 2: Run the seed against the dev database**

Run from `server/`: `npm run seed`
Expected: prints "Seeded sample data."

- [ ] **Step 3: Commit**

```bash
git add server/prisma/seed.js
git commit -m "chore: add seed script with sample data"
```

---

## Task 11: Frontend scaffold (Vite + MUI + Router)

**Files:**
- Create: `client/` Vite project, `client/vite.config.js`, `client/src/api/client.js`, `client/src/main.jsx`, `client/src/App.jsx`, `client/src/components/Layout.jsx`

- [ ] **Step 1: Create the Vite React app and install dependencies**

Run from `family-budget/`:

```bash
npm create vite@latest client -- --template react
cd client
npm install
npm install @mui/material @emotion/react @emotion/styled @mui/icons-material react-router-dom recharts
```

- [ ] **Step 2: Configure the dev proxy to the backend**

Replace `client/vite.config.js` with:

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
```

- [ ] **Step 2.5: Add a test script alias for the demo**

In `client/package.json`, ensure the `"scripts"` include:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

- [ ] **Step 3: Create the API client**

`client/src/api/client.js`:

```js
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return body;
}

export function makeResource(name) {
  return {
    list: (query = "") => request(`/${name}${query}`),
    get: (id) => request(`/${name}/${id}`),
    create: (data) => request(`/${name}`, { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/${name}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id) => request(`/${name}/${id}`, { method: "DELETE" }),
  };
}

export const members = makeResource("members");
export const categories = makeResource("categories");
export const transactions = makeResource("transactions");

export const analytics = {
  settlement: (memberId, month, year) =>
    request(`/settlement?memberId=${memberId}&month=${month}&year=${year}`),
  monthlyReport: (month, year) => request(`/reports/monthly?month=${month}&year=${year}`),
  dashboard: (month, year) => request(`/dashboard?month=${month}&year=${year}`),
};
```

- [ ] **Step 4: Create the Layout with navigation**

`client/src/components/Layout.jsx`:

```jsx
import { AppBar, Toolbar, Typography, Button, Container, Box } from "@mui/material";
import { Link, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/members", label: "Members" },
  { to: "/categories", label: "Categories" },
  { to: "/transactions", label: "Transactions" },
  { to: "/settlement", label: "Settlement" },
  { to: "/report", label: "Report" },
];

export default function Layout() {
  return (
    <Box>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ mr: 3 }}>
            Family Budget
          </Typography>
          {links.map((l) => (
            <Button key={l.to} color="inherit" component={Link} to={l.to}>
              {l.label}
            </Button>
          ))}
        </Toolbar>
      </AppBar>
      <Container sx={{ mt: 4, mb: 8 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
```

- [ ] **Step 5: Create the routes in App.jsx**

`client/src/App.jsx`:

```jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import MembersPage from "./pages/MembersPage";
import CategoriesPage from "./pages/CategoriesPage";
import TransactionsPage from "./pages/TransactionsPage";
import SettlementPage from "./pages/SettlementPage";
import ReportPage from "./pages/ReportPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="settlement" element={<SettlementPage />} />
          <Route path="report" element={<ReportPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 6: Wire up the MUI theme in main.jsx**

Replace `client/src/main.jsx` with:

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App";

const theme = createTheme({ palette: { mode: "light" } });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
```

- [ ] **Step 7: Create placeholder pages so the app compiles**

Create each of these six files with a minimal stub (they are fully implemented in later tasks):

`client/src/pages/Dashboard.jsx`:

```jsx
export default function Dashboard() {
  return <div>Dashboard</div>;
}
```

`client/src/pages/MembersPage.jsx`:

```jsx
export default function MembersPage() {
  return <div>Members</div>;
}
```

`client/src/pages/CategoriesPage.jsx`:

```jsx
export default function CategoriesPage() {
  return <div>Categories</div>;
}
```

`client/src/pages/TransactionsPage.jsx`:

```jsx
export default function TransactionsPage() {
  return <div>Transactions</div>;
}
```

`client/src/pages/SettlementPage.jsx`:

```jsx
export default function SettlementPage() {
  return <div>Settlement</div>;
}
```

`client/src/pages/ReportPage.jsx`:

```jsx
export default function ReportPage() {
  return <div>Report</div>;
}
```

- [ ] **Step 8: Run the dev server and verify navigation**

Start the backend (`cd server && npm run dev`) in one terminal, then the frontend (`cd client && npm run dev`). Open `http://localhost:5173`.
Expected: the AppBar shows all six links and clicking them swaps the placeholder text.

- [ ] **Step 9: Commit**

```bash
git add client/
git commit -m "feat: scaffold React frontend with routing, MUI, and API client"
```

---

## Task 12: Members page (CRUD UI)

**Files:**
- Create: `client/src/components/ConfirmDialog.jsx`
- Modify: `client/src/pages/MembersPage.jsx`

- [ ] **Step 1: Create a reusable confirm dialog**

`client/src/components/ConfirmDialog.jsx`:

```jsx
import { Dialog, DialogTitle, DialogActions, Button } from "@mui/material";

export default function ConfirmDialog({ open, title, onConfirm, onCancel }) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>{title}</DialogTitle>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button color="error" onClick={onConfirm}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

- [ ] **Step 2: Implement the Members page**

Replace `client/src/pages/MembersPage.jsx` with:

```jsx
import { useEffect, useState } from "react";
import {
  Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert,
} from "@mui/material";
import { members as api } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";

const empty = { name: "", monthlyContribution: 0 };

export default function MembersPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.list().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (row) => {
    setForm({ name: row.name, monthlyContribution: row.monthlyContribution });
    setEditId(row.id); setOpen(true);
  };

  const save = async () => {
    try {
      const payload = { ...form, monthlyContribution: Number(form.monthlyContribution) };
      if (editId) await api.update(editId, payload);
      else await api.create(payload);
      setOpen(false); load();
    } catch (e) { setError(e.message); }
  };

  const confirmDelete = async () => {
    try { await api.remove(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4">Members</Typography>
        <Button variant="contained" onClick={openCreate}>Add member</Button>
      </Stack>
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell align="right">Monthly contribution</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.name}</TableCell>
              <TableCell align="right">{r.monthlyContribution}</TableCell>
              <TableCell align="right">
                <Button onClick={() => openEdit(r)}>Edit</Button>
                <Button color="error" onClick={() => setDeleteId(r.id)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{editId ? "Edit member" : "Add member"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <TextField label="Monthly contribution" type="number" value={form.monthlyContribution}
              onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={deleteId !== null} title="Delete this member?"
        onConfirm={confirmDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
```

- [ ] **Step 3: Verify in the browser**

With both servers running, open `http://localhost:5173/members`. Add a member, edit it, delete it.
Expected: the table updates after each action; validation errors appear as an alert.

- [ ] **Step 4: Commit**

```bash
git add client/src/pages/MembersPage.jsx client/src/components/ConfirmDialog.jsx
git commit -m "feat: add Members CRUD page"
```

---

## Task 13: Categories page (CRUD UI)

**Files:**
- Modify: `client/src/pages/CategoriesPage.jsx`

- [ ] **Step 1: Implement the Categories page**

Replace `client/src/pages/CategoriesPage.jsx` with:

```jsx
import { useEffect, useState } from "react";
import {
  Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert,
} from "@mui/material";
import { categories as api } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";

const empty = { name: "", type: "EXPENSE" };

export default function CategoriesPage() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.list().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (row) => { setForm({ name: row.name, type: row.type }); setEditId(row.id); setOpen(true); };

  const save = async () => {
    try {
      if (editId) await api.update(editId, form);
      else await api.create(form);
      setOpen(false); load();
    } catch (e) { setError(e.message); }
  };

  const confirmDelete = async () => {
    try { await api.remove(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4">Categories</Typography>
        <Button variant="contained" onClick={openCreate}>Add category</Button>
      </Stack>
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.name}</TableCell>
              <TableCell>{r.type}</TableCell>
              <TableCell align="right">
                <Button onClick={() => openEdit(r)}>Edit</Button>
                <Button color="error" onClick={() => setDeleteId(r.id)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>{editId ? "Edit category" : "Add category"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField label="Name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <TextField select label="Type" value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <MenuItem value="INCOME">INCOME</MenuItem>
              <MenuItem value="EXPENSE">EXPENSE</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={deleteId !== null} title="Delete this category?"
        onConfirm={confirmDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
```

- [ ] **Step 2: Verify in the browser**

Open `http://localhost:5173/categories`. Add an INCOME and an EXPENSE category, edit, delete.
Expected: table updates; type dropdown works.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/CategoriesPage.jsx
git commit -m "feat: add Categories CRUD page"
```

---

## Task 14: Transactions page (CRUD UI with dropdowns)

**Files:**
- Modify: `client/src/pages/TransactionsPage.jsx`

- [ ] **Step 1: Implement the Transactions page**

Replace `client/src/pages/TransactionsPage.jsx` with:

```jsx
import { useEffect, useState } from "react";
import {
  Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
  TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert,
} from "@mui/material";
import { transactions as api, members as membersApi, categories as categoriesApi } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";

const empty = { memberId: "", categoryId: "", amount: "", date: "", description: "" };

export default function TransactionsPage() {
  const [rows, setRows] = useState([]);
  const [members, setMembers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.list().then(setRows).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    membersApi.list().then(setMembers);
    categoriesApi.list().then(setCategories);
  }, []);

  const openCreate = () => { setForm(empty); setEditId(null); setOpen(true); };
  const openEdit = (row) => {
    setForm({
      memberId: row.memberId, categoryId: row.categoryId, amount: row.amount,
      date: row.date.slice(0, 10), description: row.description || "",
    });
    setEditId(row.id); setOpen(true);
  };

  const save = async () => {
    try {
      const payload = {
        memberId: Number(form.memberId), categoryId: Number(form.categoryId),
        amount: Number(form.amount), date: form.date || undefined, description: form.description,
      };
      if (editId) await api.update(editId, payload);
      else await api.create(payload);
      setOpen(false); load();
    } catch (e) { setError(e.message); }
  };

  const confirmDelete = async () => {
    try { await api.remove(deleteId); setDeleteId(null); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4">Transactions</Typography>
        <Button variant="contained" onClick={openCreate}>Add transaction</Button>
      </Stack>
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Member</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell>{r.date.slice(0, 10)}</TableCell>
              <TableCell>{r.member?.name}</TableCell>
              <TableCell>{r.category?.name}</TableCell>
              <TableCell>{r.category?.type}</TableCell>
              <TableCell align="right">{r.amount}</TableCell>
              <TableCell align="right">
                <Button onClick={() => openEdit(r)}>Edit</Button>
                <Button color="error" onClick={() => setDeleteId(r.id)}>Delete</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth>
        <DialogTitle>{editId ? "Edit transaction" : "Add transaction"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField select label="Member" value={form.memberId}
              onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
              {members.map((m) => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
            </TextField>
            <TextField select label="Category" value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.name} ({c.type})</MenuItem>
              ))}
            </TextField>
            <TextField label="Amount" type="number" value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <TextField label="Date" type="date" InputLabelProps={{ shrink: true }} value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <TextField label="Description" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={deleteId !== null} title="Delete this transaction?"
        onConfirm={confirmDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
```

- [ ] **Step 2: Verify in the browser**

Open `http://localhost:5173/transactions`. Create a transaction selecting a member and category; confirm the row shows the related names and the category type.
Expected: CRUD works; the member/category dropdowns are populated.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/TransactionsPage.jsx
git commit -m "feat: add Transactions CRUD page with member/category selectors"
```

---

## Task 15: Settlement page (cross-entity feature UI)

**Files:**
- Modify: `client/src/pages/SettlementPage.jsx`

- [ ] **Step 1: Implement the Settlement page**

Replace `client/src/pages/SettlementPage.jsx` with:

```jsx
import { useEffect, useState } from "react";
import {
  Typography, TextField, MenuItem, Stack, Button, Alert, Card, CardContent,
  Table, TableHead, TableRow, TableCell, TableBody,
} from "@mui/material";
import { members as membersApi, analytics } from "../api/client";

const now = new Date();

export default function SettlementPage() {
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState("");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { membersApi.list().then(setMembers); }, []);

  const run = async () => {
    setError("");
    try {
      setResult(await analytics.settlement(memberId, month, year));
    } catch (e) { setError(e.message); setResult(null); }
  };

  return (
    <div>
      <Typography variant="h4" mb={2}>Monthly settlement</Typography>
      <Stack direction="row" spacing={2} mb={3} alignItems="center">
        <TextField select label="Member" value={memberId} sx={{ minWidth: 160 }}
          onChange={(e) => setMemberId(e.target.value)}>
          {members.map((m) => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
        </TextField>
        <TextField label="Month" type="number" value={month}
          onChange={(e) => setMonth(e.target.value)} sx={{ width: 100 }} />
        <TextField label="Year" type="number" value={year}
          onChange={(e) => setYear(e.target.value)} sx={{ width: 120 }} />
        <Button variant="contained" onClick={run} disabled={!memberId}>Compute</Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {result && (
        <>
          <Stack direction="row" spacing={2} mb={3}>
            <SummaryCard label="Contribution" value={result.monthlyContribution} />
            <SummaryCard label="Income" value={result.income} />
            <SummaryCard label="Expenses" value={result.expenses} />
            <SummaryCard label="Net" value={result.net} />
          </Stack>
          <Typography variant="h6" mb={1}>By category</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {result.byCategory.map((c) => (
                <TableRow key={c.categoryId}>
                  <TableCell>{c.categoryName}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell align="right">{c.total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <Card sx={{ minWidth: 140 }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5">{value}</Typography>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify in the browser**

Open `http://localhost:5173/settlement`. Pick a member and month (use seeded data: month 1, year 2026), click Compute.
Expected: summary cards and the per-category table populate.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/SettlementPage.jsx
git commit -m "feat: add settlement page (cross-entity feature UI)"
```

---

## Task 16: Report page (with charts)

**Files:**
- Modify: `client/src/pages/ReportPage.jsx`

- [ ] **Step 1: Implement the Report page**

Replace `client/src/pages/ReportPage.jsx` with:

```jsx
import { useState } from "react";
import {
  Typography, TextField, Stack, Button, Alert, Card, CardContent,
  Table, TableHead, TableRow, TableCell, TableBody,
} from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { analytics } from "../api/client";

const now = new Date();

export default function ReportPage() {
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const run = async () => {
    setError("");
    try { setReport(await analytics.monthlyReport(month, year)); }
    catch (e) { setError(e.message); setReport(null); }
  };

  return (
    <div>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h4">Monthly household report</Typography>
        <Button variant="outlined" onClick={() => window.print()} disabled={!report}>Print</Button>
      </Stack>

      <Stack direction="row" spacing={2} mb={3} alignItems="center">
        <TextField label="Month" type="number" value={month}
          onChange={(e) => setMonth(e.target.value)} sx={{ width: 100 }} />
        <TextField label="Year" type="number" value={year}
          onChange={(e) => setYear(e.target.value)} sx={{ width: 120 }} />
        <Button variant="contained" onClick={run}>Generate</Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {report && (
        <>
          <Stack direction="row" spacing={2} mb={3}>
            <SummaryCard label="Income" value={report.totals.income} />
            <SummaryCard label="Expenses" value={report.totals.expenses} />
            <SummaryCard label="Net" value={report.totals.net} />
          </Stack>

          <Typography variant="h6" mb={1}>Income vs expenses per member</Typography>
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={report.byMember}>
                <XAxis dataKey="memberName" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="income" fill="#2e7d32" />
                <Bar dataKey="expenses" fill="#c62828" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <Typography variant="h6" mt={3} mb={1}>Per member</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Member</TableCell>
                <TableCell align="right">Contribution</TableCell>
                <TableCell align="right">Income</TableCell>
                <TableCell align="right">Expenses</TableCell>
                <TableCell align="right">Net</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.byMember.map((m) => (
                <TableRow key={m.memberId}>
                  <TableCell>{m.memberName}</TableCell>
                  <TableCell align="right">{m.monthlyContribution}</TableCell>
                  <TableCell align="right">{m.income}</TableCell>
                  <TableCell align="right">{m.expenses}</TableCell>
                  <TableCell align="right">{m.net}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Typography variant="h6" mt={3} mb={1}>Per category</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.byCategory.map((c) => (
                <TableRow key={c.categoryId}>
                  <TableCell>{c.categoryName}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell align="right">{c.total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <Card sx={{ minWidth: 140 }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5">{value}</Typography>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify in the browser**

Open `http://localhost:5173/report`. Generate for month 1, year 2026.
Expected: summary cards, a bar chart, and the two tables render; Print opens the browser print dialog.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/ReportPage.jsx
git commit -m "feat: add monthly report page with charts"
```

---

## Task 17: Dashboard page

**Files:**
- Modify: `client/src/pages/Dashboard.jsx`

- [ ] **Step 1: Implement the Dashboard**

Replace `client/src/pages/Dashboard.jsx` with:

```jsx
import { useEffect, useState } from "react";
import { Typography, Stack, Card, CardContent, Alert } from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { analytics } from "../api/client";

const now = new Date();

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    analytics
      .dashboard(now.getMonth() + 1, now.getFullYear())
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Typography>Loading…</Typography>;

  return (
    <div>
      <Typography variant="h4" mb={1}>Dashboard</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Current month: {data.month}/{data.year}
      </Typography>

      <Stack direction="row" spacing={2} mb={4}>
        <SummaryCard label="Members" value={data.memberCount} />
        <SummaryCard label="Income" value={data.totals.income} />
        <SummaryCard label="Expenses" value={data.totals.expenses} />
        <SummaryCard label="Net" value={data.totals.net} />
      </Stack>

      <Typography variant="h6" mb={1}>Spending by category</Typography>
      <div style={{ width: "100%", height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={data.byCategory}>
            <XAxis dataKey="categoryName" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="total" fill="#1976d2" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <Card sx={{ minWidth: 140 }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5">{value}</Typography>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Verify in the browser**

Open `http://localhost:5173/`. With seeded data, set the system date context aside — the dashboard queries the current month, so if seeded data is in Jan 2026 and the current month differs, totals may be zero. To verify with data, temporarily change `now.getMonth() + 1` usage by generating January data, or add a transaction dated today.
Expected: summary cards render; chart shows categories when the current month has transactions.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/Dashboard.jsx
git commit -m "feat: add dashboard page with current-month totals"
```

---

## Task 18: Playwright end-to-end test (GUI/Web testing for Task 3)

**Files:**
- Create: `tests-e2e/playwright.config.js`, `tests-e2e/budget.spec.js`, `tests-e2e/package.json`

- [ ] **Step 1: Initialize the e2e package and install Playwright**

Run from `family-budget/tests-e2e`:

```bash
npm init -y
npm install -D @playwright/test
npx playwright install
```

- [ ] **Step 2: Create the Playwright config**

`tests-e2e/playwright.config.js`:

```js
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: ".",
  use: { baseURL: "http://localhost:5173", headless: true },
});
```

- [ ] **Step 3: Write the end-to-end flow**

`tests-e2e/budget.spec.js`:

```js
const { test, expect } = require("@playwright/test");

test("add member, category, transaction and view settlement", async ({ page }) => {
  const stamp = Date.now();
  const memberName = `E2E Member ${stamp}`;

  await page.goto("/members");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.getByLabel("Name").fill(memberName);
  await page.getByLabel("Monthly contribution").fill("1000");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(memberName)).toBeVisible();

  await page.goto("/categories");
  await page.getByRole("button", { name: "Add category" }).click();
  await page.getByLabel("Name").fill(`Salary ${stamp}`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Salary ${stamp}`)).toBeVisible();

  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction" }).click();
  await page.getByLabel("Member").click();
  await page.getByRole("option", { name: memberName }).click();
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: `Salary ${stamp} (INCOME)` }).click();
  await page.getByLabel("Amount").fill("500");
  await page.getByLabel("Date").fill("2026-01-15");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(memberName).first()).toBeVisible();

  await page.goto("/settlement");
  await page.getByLabel("Member").click();
  await page.getByRole("option", { name: memberName }).click();
  await page.getByLabel("Month").fill("1");
  await page.getByLabel("Year").fill("2026");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText("Income")).toBeVisible();
});
```

- [ ] **Step 4: Run the end-to-end test**

Start the backend and frontend, then run from `tests-e2e/`: `npx playwright test`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add tests-e2e/
git commit -m "test: add Playwright end-to-end flow"
```

---

## Task 19: README + final verification

**Files:**
- Create: `family-budget/README.md`

- [ ] **Step 1: Write the README**

`family-budget/README.md`:

```markdown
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
```

- [ ] **Step 2: Run the full backend test suite one more time**

Run from `server/`: `npm test`
Expected: all suites pass.

- [ ] **Step 3: Commit**

```bash
git add family-budget/README.md
git commit -m "docs: add project README with run and test instructions"
```

---

## Self-Review Notes

- **Spec coverage:** 3 CRUD entities (Tasks 4–6, 12–14), cross-entity settlement (Tasks 7, 9, 15), report (Tasks 8, 9, 16), MVC layering (Tasks 1–2, 9), dashboard extra (Tasks 9, 17), charts (Tasks 16–17), testing harness for Tasks 2 & 3 (Tasks 3, 4–9, 18).
- **Naming consistency:** `computeSettlement(member, transactions)` and `buildMonthlyReport(members, transactions)` are used identically across services, controllers, and tests. API resource names (`members`, `categories`, `transactions`, `settlement`, `reports/monthly`, `dashboard`) match between backend routes and the frontend `client.js`.
- **Transaction type:** derived from `category.type` everywhere (no `type` column on Transaction), matching the spec decision.
```

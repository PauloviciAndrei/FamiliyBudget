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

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

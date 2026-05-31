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

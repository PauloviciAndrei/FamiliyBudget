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

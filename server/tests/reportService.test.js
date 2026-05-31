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

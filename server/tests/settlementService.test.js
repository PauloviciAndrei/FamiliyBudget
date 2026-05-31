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

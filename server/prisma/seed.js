require("dotenv/config");
const prisma = require("../src/prisma");

const MEMBERS = [
  { name: "Alice", monthlyContribution: 1200 },
  { name: "Bob", monthlyContribution: 950 },
  { name: "Carol", monthlyContribution: 800 },
  { name: "David", monthlyContribution: 1100 },
  { name: "Eve", monthlyContribution: 600 },
  { name: "Frank", monthlyContribution: 750 },
];

const CATEGORIES = [
  { name: "Salary", type: "INCOME" },
  { name: "Freelance", type: "INCOME" },
  { name: "Investments", type: "INCOME" },
  { name: "Gifts Received", type: "INCOME" },
  { name: "Rent", type: "EXPENSE" },
  { name: "Utilities", type: "EXPENSE" },
  { name: "Groceries", type: "EXPENSE" },
  { name: "Transport", type: "EXPENSE" },
  { name: "Healthcare", type: "EXPENSE" },
  { name: "Entertainment", type: "EXPENSE" },
  { name: "Education", type: "EXPENSE" },
  { name: "Clothing", type: "EXPENSE" },
  { name: "Subscriptions", type: "EXPENSE" },
  { name: "Dining Out", type: "EXPENSE" },
];

const DESCRIPTIONS = {
  Salary: ["Monthly paycheck", "Bonus payment", "Overtime pay"],
  Freelance: ["Client project", "Consulting fee", "Side gig"],
  Investments: ["Dividend payout", "Bond interest", "Stock sale"],
  "Gifts Received": ["Birthday gift", "Holiday gift", "Family contribution"],
  Rent: ["Apartment rent", "Storage unit", "Parking spot"],
  Utilities: ["Electric bill", "Water bill", "Internet", "Gas bill"],
  Groceries: ["Weekly shopping", "Farmers market", "Bulk purchase"],
  Transport: ["Bus pass", "Fuel", "Car maintenance", "Taxi ride"],
  Healthcare: ["Pharmacy", "Doctor visit", "Dental checkup", "Insurance copay"],
  Entertainment: ["Cinema tickets", "Concert", "Streaming bundle", "Board games"],
  Education: ["Online course", "Textbooks", "Workshop fee"],
  Clothing: ["Winter jacket", "Shoes", "Work attire"],
  Subscriptions: ["Music streaming", "Cloud storage", "Gym membership"],
  "Dining Out": ["Restaurant dinner", "Coffee shop", "Takeout pizza"],
};

function pick(arr, index) {
  return arr[index % arr.length];
}

function amountForCategory(categoryName, type, seed) {
  const ranges = {
    Salary: [2800, 5200],
    Freelance: [200, 1500],
    Investments: [50, 800],
    "Gifts Received": [25, 300],
    Rent: [400, 900],
    Utilities: [40, 180],
    Groceries: [35, 220],
    Transport: [15, 120],
    Healthcare: [20, 350],
    Entertainment: [10, 150],
    Education: [30, 400],
    Clothing: [25, 200],
    Subscriptions: [8, 45],
    "Dining Out": [12, 95],
  };

  const [min, max] = ranges[categoryName] ?? (type === "INCOME" ? [100, 500] : [20, 150]);
  const span = max - min;
  return Math.round((min + (seed % 100) * (span / 99)) * 100) / 100;
}

function buildTransactions(members, categories) {
  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");
  const transactions = [];
  let seed = 1;

  // Jan 2026 through May 2026 (current month for demo)
  for (let month = 0; month < 5; month += 1) {
    const year = 2026;

    for (const member of members) {
      // 1–2 income entries per member per month
      const incomeCount = 1 + (seed % 2);
      for (let i = 0; i < incomeCount; i += 1) {
        const category = pick(incomeCategories, seed);
        const day = 1 + (seed % 5);
        transactions.push({
          memberId: member.id,
          categoryId: category.id,
          amount: amountForCategory(category.name, "INCOME", seed * 17),
          date: new Date(year, month, day),
          description: pick(DESCRIPTIONS[category.name], seed),
        });
        seed += 1;
      }

      // 6–10 expenses per member per month
      const expenseCount = 6 + (seed % 5);
      for (let i = 0; i < expenseCount; i += 1) {
        const category = pick(expenseCategories, seed + i * 3);
        const day = 3 + ((seed + i * 2) % 25);
        transactions.push({
          memberId: member.id,
          categoryId: category.id,
          amount: amountForCategory(category.name, "EXPENSE", seed * 13 + i),
          date: new Date(year, month, day),
          description: pick(DESCRIPTIONS[category.name], seed + i),
        });
        seed += 1;
      }
    }

    // Shared household expenses (rotating payer)
    const sharedExpenses = [
      { name: "Rent", day: 1, amount: 1850 },
      { name: "Utilities", day: 8, amount: 210 },
      { name: "Groceries", day: 15, amount: 320 },
      { name: "Subscriptions", day: 20, amount: 55 },
    ];

    for (const shared of sharedExpenses) {
      const payer = pick(members, month + shared.day);
      const category = categories.find((c) => c.name === shared.name);
      transactions.push({
        memberId: payer.id,
        categoryId: category.id,
        amount: shared.amount + (month * 7) % 40,
        date: new Date(year, month, shared.day),
        description: `Household ${shared.name.toLowerCase()}`,
      });
    }
  }

  return transactions;
}

async function main() {
  await prisma.transaction.deleteMany();
  await prisma.category.deleteMany();
  await prisma.member.deleteMany();

  const members = [];
  for (const data of MEMBERS) {
    members.push(await prisma.member.create({ data }));
  }

  const categories = [];
  for (const data of CATEGORIES) {
    categories.push(await prisma.category.create({ data }));
  }

  const transactions = buildTransactions(members, categories);
  await prisma.transaction.createMany({ data: transactions });

  console.log(
    `Seeded ${members.length} members, ${categories.length} categories, ${transactions.length} transactions.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

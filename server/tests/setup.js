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

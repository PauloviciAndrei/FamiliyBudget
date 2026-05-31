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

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

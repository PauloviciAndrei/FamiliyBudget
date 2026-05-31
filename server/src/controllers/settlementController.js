const prisma = require("../prisma");
const { computeSettlement } = require("../services/settlementService");
const { monthRange } = require("../services/dateRange");

exports.get = async (req, res) => {
  const memberId = Number(req.query.memberId);
  if (!memberId) {
    const err = new Error("memberId is required");
    err.status = 400;
    throw err;
  }

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) {
    const err = new Error("Member not found");
    err.status = 404;
    throw err;
  }

  const { start, end } = monthRange(req.query.month, req.query.year);
  const transactions = await prisma.transaction.findMany({
    where: { memberId, date: { gte: start, lt: end } },
    include: { category: true },
  });

  res.json(computeSettlement(member, transactions));
};

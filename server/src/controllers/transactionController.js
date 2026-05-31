const prisma = require("../prisma");

async function parseTransactionBody(body) {
  const memberId = Number(body.memberId);
  const categoryId = Number(body.categoryId);
  const amount = Number(body.amount);

  if (!amount || amount <= 0) {
    const err = new Error("amount must be a positive number");
    err.status = 400;
    throw err;
  }

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) {
    const err = new Error("memberId does not reference an existing member");
    err.status = 400;
    throw err;
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    const err = new Error("categoryId does not reference an existing category");
    err.status = 400;
    throw err;
  }

  return {
    memberId,
    categoryId,
    amount,
    description: typeof body.description === "string" ? body.description : null,
    date: body.date ? new Date(body.date) : new Date(),
  };
}

async function findTransactionOr404(id) {
  const tx = await prisma.transaction.findUnique({
    where: { id: Number(id) },
    include: { member: true, category: true },
  });
  if (!tx) {
    const err = new Error("Transaction not found");
    err.status = 404;
    throw err;
  }
  return tx;
}

exports.list = async (req, res) => {
  const where = {};
  if (req.query.memberId) where.memberId = Number(req.query.memberId);
  if (req.query.categoryId) where.categoryId = Number(req.query.categoryId);

  const transactions = await prisma.transaction.findMany({
    where,
    include: { member: true, category: true },
    orderBy: { date: "desc" },
  });
  res.json(transactions);
};

exports.get = async (req, res) => {
  res.json(await findTransactionOr404(req.params.id));
};

exports.create = async (req, res) => {
  const data = await parseTransactionBody(req.body);
  const tx = await prisma.transaction.create({
    data,
    include: { member: true, category: true },
  });
  res.status(201).json(tx);
};

exports.update = async (req, res) => {
  await findTransactionOr404(req.params.id);
  const data = await parseTransactionBody(req.body);
  const tx = await prisma.transaction.update({
    where: { id: Number(req.params.id) },
    data,
    include: { member: true, category: true },
  });
  res.json(tx);
};

exports.remove = async (req, res) => {
  await findTransactionOr404(req.params.id);
  await prisma.transaction.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};

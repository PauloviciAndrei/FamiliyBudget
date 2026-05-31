const prisma = require("../prisma");

function parseMemberBody(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    const err = new Error("Member name is required");
    err.status = 400;
    throw err;
  }
  const monthlyContribution = Number(body.monthlyContribution) || 0;
  if (monthlyContribution < 0) {
    const err = new Error("monthlyContribution cannot be negative");
    err.status = 400;
    throw err;
  }
  return { name, monthlyContribution };
}

async function findMemberOr404(id) {
  const member = await prisma.member.findUnique({ where: { id: Number(id) } });
  if (!member) {
    const err = new Error("Member not found");
    err.status = 404;
    throw err;
  }
  return member;
}

exports.list = async (req, res) => {
  const members = await prisma.member.findMany({ orderBy: { id: "asc" } });
  res.json(members);
};

exports.get = async (req, res) => {
  const member = await findMemberOr404(req.params.id);
  res.json(member);
};

exports.create = async (req, res) => {
  const data = parseMemberBody(req.body);
  const member = await prisma.member.create({ data });
  res.status(201).json(member);
};

exports.update = async (req, res) => {
  await findMemberOr404(req.params.id);
  const data = parseMemberBody(req.body);
  const member = await prisma.member.update({
    where: { id: Number(req.params.id) },
    data,
  });
  res.json(member);
};

exports.remove = async (req, res) => {
  await findMemberOr404(req.params.id);
  await prisma.member.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};

const prisma = require("../prisma");

const TYPES = ["INCOME", "EXPENSE"];

function parseCategoryBody(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    const err = new Error("Category name is required");
    err.status = 400;
    throw err;
  }
  if (!TYPES.includes(body.type)) {
    const err = new Error("Category type must be INCOME or EXPENSE");
    err.status = 400;
    throw err;
  }
  return { name, type: body.type };
}

async function findCategoryOr404(id) {
  const category = await prisma.category.findUnique({ where: { id: Number(id) } });
  if (!category) {
    const err = new Error("Category not found");
    err.status = 404;
    throw err;
  }
  return category;
}

exports.list = async (req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { id: "asc" } }));
};

exports.get = async (req, res) => {
  res.json(await findCategoryOr404(req.params.id));
};

exports.create = async (req, res) => {
  const data = parseCategoryBody(req.body);
  res.status(201).json(await prisma.category.create({ data }));
};

exports.update = async (req, res) => {
  await findCategoryOr404(req.params.id);
  const data = parseCategoryBody(req.body);
  res.json(
    await prisma.category.update({ where: { id: Number(req.params.id) }, data })
  );
};

exports.remove = async (req, res) => {
  await findCategoryOr404(req.params.id);
  await prisma.category.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
};

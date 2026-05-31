function computeSettlement(member, transactions) {
  const groups = new Map();
  let income = 0;
  let expenses = 0;

  for (const tx of transactions) {
    const { type, id, name } = tx.category;
    if (type === "INCOME") income += tx.amount;
    else if (type === "EXPENSE") expenses += tx.amount;

    if (!groups.has(id)) {
      groups.set(id, { categoryId: id, categoryName: name, type, total: 0 });
    }
    groups.get(id).total += tx.amount;
  }

  const monthlyContribution = member.monthlyContribution || 0;

  return {
    memberId: member.id,
    memberName: member.name,
    monthlyContribution,
    income,
    expenses,
    net: monthlyContribution + income - expenses,
    byCategory: Array.from(groups.values()),
  };
}

module.exports = { computeSettlement };

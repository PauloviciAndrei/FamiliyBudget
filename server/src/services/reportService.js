const { computeSettlement } = require("./settlementService");

function buildMonthlyReport(members, transactions) {
  let income = 0;
  let expenses = 0;
  const categoryGroups = new Map();

  for (const tx of transactions) {
    const { type, id, name } = tx.category;
    if (type === "INCOME") income += tx.amount;
    else if (type === "EXPENSE") expenses += tx.amount;

    if (!categoryGroups.has(id)) {
      categoryGroups.set(id, { categoryId: id, categoryName: name, type, total: 0 });
    }
    categoryGroups.get(id).total += tx.amount;
  }

  const byMember = members.map((member) => {
    const memberTx = transactions.filter((t) => t.memberId === member.id);
    const settlement = computeSettlement(member, memberTx);
    return {
      memberId: member.id,
      memberName: member.name,
      monthlyContribution: settlement.monthlyContribution,
      income: settlement.income,
      expenses: settlement.expenses,
      net: settlement.net,
    };
  });

  return {
    totals: { income, expenses, net: income - expenses },
    byMember,
    byCategory: Array.from(categoryGroups.values()),
  };
}

module.exports = { buildMonthlyReport };

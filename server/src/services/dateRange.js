function monthRange(month, year) {
  const m = Number(month);
  const y = Number(year);
  if (!m || !y || m < 1 || m > 12) {
    const err = new Error("Valid month (1-12) and year are required");
    err.status = 400;
    throw err;
  }
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return { start, end };
}

module.exports = { monthRange };

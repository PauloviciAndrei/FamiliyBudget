const express = require("express");
const settlement = require("../controllers/settlementController");
const report = require("../controllers/reportController");
const dashboard = require("../controllers/dashboardController");

const router = express.Router();

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/settlement", asyncWrap(settlement.get));
router.get("/reports/monthly", asyncWrap(report.monthly));
router.get("/dashboard", asyncWrap(dashboard.get));

module.exports = router;

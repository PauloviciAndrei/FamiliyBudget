const express = require("express");
const memberRoutes = require("./memberRoutes");
const categoryRoutes = require("./categoryRoutes");
const transactionRoutes = require("./transactionRoutes");
const analyticsRoutes = require("./analyticsRoutes");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));
router.use("/members", memberRoutes);
router.use("/categories", categoryRoutes);
router.use("/transactions", transactionRoutes);
router.use("/", analyticsRoutes);

module.exports = router;

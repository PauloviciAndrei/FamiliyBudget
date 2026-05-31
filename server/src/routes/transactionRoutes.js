const express = require("express");
const c = require("../controllers/transactionController");

const router = express.Router();

function asyncWrap(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/", asyncWrap(c.list));
router.get("/:id", asyncWrap(c.get));
router.post("/", asyncWrap(c.create));
router.put("/:id", asyncWrap(c.update));
router.delete("/:id", asyncWrap(c.remove));

module.exports = router;

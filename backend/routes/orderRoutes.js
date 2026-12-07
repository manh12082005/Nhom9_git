const express = require("express");
const {
    checkout,
    getOrderDetail,
    getOrderHistory
} = require("../controllers/orderController");
const {
    authenticate,
    requireRole
} = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate, requireRole("CUSTOMER"));

router.post("/", checkout);
router.get("/", getOrderHistory);
router.get("/:id", getOrderDetail);

module.exports = router;

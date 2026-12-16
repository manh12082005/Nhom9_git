const express = require("express");
const {
    cancelCustomerOrder,
    checkout,
    getOrderDetail,
    getOrderHistory,
    markCustomerOrderReceived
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
router.patch("/:orderId/cancel", cancelCustomerOrder);
router.patch("/:orderId/received", markCustomerOrderReceived);

module.exports = router;

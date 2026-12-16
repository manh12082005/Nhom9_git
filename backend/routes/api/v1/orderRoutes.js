const express = require("express");
const authenticateMiddleware = require("../../../middleware/authenticateMiddleware");
const authorizeCustomerMiddleware = require("../../../middleware/authorizeCustomerMiddleware");
const orderController = require("../../../controllers/orderController");

const router = express.Router();

router.patch("/:orderId/cancel", authenticateMiddleware, authorizeCustomerMiddleware, orderController.cancelCustomerOrder);
router.patch("/:orderId/received", authenticateMiddleware, authorizeCustomerMiddleware, orderController.markCustomerOrderReceived);

module.exports = router;

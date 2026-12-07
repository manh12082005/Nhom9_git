const express = require("express");
const {
    addCartItem,
    confirmCartItemPrice,
    getCustomerCart,
    removeCartItem,
    updateCartItem
} = require("../controllers/cartController");
const {
    authenticate,
    requireRole
} = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate, requireRole("CUSTOMER"));

router.get("/", getCustomerCart);
router.post("/items", addCartItem);
router.patch("/items/:productId", updateCartItem);
router.delete("/items/:productId", removeCartItem);
router.post("/items/:productId/confirm-price", confirmCartItemPrice);

module.exports = router;

const {
    ERROR_MESSAGES,
    sendErrorResponse
} = require("../middlewares/authMiddleware");
const {
    CartServiceError,
    addItem,
    confirmPrice,
    getCart,
    removeItem,
    updateQuantity
} = require("../services/cartService");

const handleCartError = (res, error, action) => {
    if (error instanceof CartServiceError) {
        return sendErrorResponse(
            res,
            error.statusCode,
            error.code,
            error.message
        );
    }

    if (error && error.name === "ValidationError") {
        return sendErrorResponse(
            res,
            400,
            "VALIDATION_ERROR",
            "Dữ liệu giỏ hàng không hợp lệ."
        );
    }

    console.error(`Cart ${action} error:`, error ? error.message : "Unknown error");
    return sendErrorResponse(
        res,
        500,
        "INTERNAL_ERROR",
        ERROR_MESSAGES.INTERNAL_ERROR
    );
};

const getCustomerCart = async (req, res) => {
    try {
        const cart = await getCart(req.user.id);
        return res.status(200).json(cart);
    } catch (error) {
        return handleCartError(res, error, "read");
    }
};

const addCartItem = async (req, res) => {
    try {
        const cart = await addItem(req.user.id, req.body || {});
        return res.status(200).json(cart);
    } catch (error) {
        return handleCartError(res, error, "add");
    }
};

const updateCartItem = async (req, res) => {
    try {
        const cart = await updateQuantity(
            req.user.id,
            req.params.productId,
            req.body || {}
        );
        return res.status(200).json(cart);
    } catch (error) {
        return handleCartError(res, error, "update");
    }
};

const removeCartItem = async (req, res) => {
    try {
        const cart = await removeItem(
            req.user.id,
            req.params.productId,
            req.body || {}
        );
        return res.status(200).json(cart);
    } catch (error) {
        return handleCartError(res, error, "remove");
    }
};

const confirmCartItemPrice = async (req, res) => {
    try {
        const cart = await confirmPrice(
            req.user.id,
            req.params.productId,
            req.body || {}
        );
        return res.status(200).json(cart);
    } catch (error) {
        return handleCartError(res, error, "price confirmation");
    }
};

module.exports = {
    addCartItem,
    confirmCartItemPrice,
    getCustomerCart,
    removeCartItem,
    updateCartItem
};

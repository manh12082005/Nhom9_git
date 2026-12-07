const {
    ERROR_MESSAGES,
    sendErrorResponse
} = require("../middlewares/authMiddleware");
const {
    OrderServiceError,
    createOrder,
    getOrderById,
    getOrderHistory: getCustomerOrderHistory
} = require("../services/orderService");

const handleOrderError = (res, error, action) => {
    if (error instanceof OrderServiceError) {
        return sendErrorResponse(
            res,
            error.statusCode,
            error.code,
            error.message,
            error.changedItems ? { changedItems: error.changedItems } : {}
        );
    }

    if (error && error.name === "ValidationError") {
        return sendErrorResponse(
            res,
            400,
            "VALIDATION_ERROR",
            "Thông tin đơn hàng không hợp lệ."
        );
    }

    console.error(
        `Order ${action} error:`,
        error ? error.message : "Unknown error"
    );
    return sendErrorResponse(
        res,
        500,
        "INTERNAL_ERROR",
        ERROR_MESSAGES.INTERNAL_ERROR
    );
};

const checkout = async (req, res) => {
    try {
        const result = await createOrder({
            userId: req.user.id,
            payload: req.body || {},
            idempotencyKey: req.get("Idempotency-Key")
        });
        return res.status(result.replayed ? 200 : 201).json(result.order);
    } catch (error) {
        return handleOrderError(res, error, "checkout");
    }
};

const getOrderHistory = async (req, res) => {
    try {
        const result = await getCustomerOrderHistory(req.user.id);
        return res.status(200).json(result);
    } catch (error) {
        return handleOrderError(res, error, "history");
    }
};

const getOrderDetail = async (req, res) => {
    try {
        const order = await getOrderById(req.user.id, req.params.id);
        return res.status(200).json(order);
    } catch (error) {
        return handleOrderError(res, error, "detail");
    }
};

module.exports = {
    checkout,
    getOrderDetail,
    getOrderHistory
};

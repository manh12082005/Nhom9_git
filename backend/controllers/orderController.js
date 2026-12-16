const mongoose = require("mongoose");
const Order = require("../models/Order");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const orderFields = "_id user items totalAmount shippingAddress customerNote preferredDate status cancelledBy cancelledAt cancellationReason createdAt updatedAt";
const nextStatus = {
    PENDING: "CONFIRMED",
    CONFIRMED: "SHIPPING",
    SHIPPING: "COMPLETED"
};

const getAdminOrders = async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};
    const statuses = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"];
    if (req.query.status) {
        if (!statuses.includes(req.query.status)) return sendError(res, 400, "Trạng thái đơn hàng không hợp lệ.", "VALIDATION_ERROR");
        filter.status = req.query.status;
    }
    if (req.query.search?.trim()) {
        const search = req.query.search.trim();
        const alternatives = [];
        if (mongoose.isValidObjectId(search)) alternatives.push({ _id: search });
        const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        const users = await User.find({ role: "CUSTOMER", $or: [{ fullName: pattern }, { email: pattern }] }).select("_id").lean();
        if (users.length) alternatives.push({ user: { $in: users.map((user) => user._id) } });
        if (!alternatives.length) return sendSuccess(res, 200, [], { page, limit, total: 0, totalPages: 0 });
        filter.$or = alternatives;
    }

    const [orders, total] = await Promise.all([
        Order.find(filter).select(orderFields).populate("user", "fullName email")
            .populate("cancelledBy", "fullName role")
            .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
        Order.countDocuments(filter)
    ]);
    return sendSuccess(res, 200, orders, { page, limit, total, totalPages: Math.ceil(total / limit) });
};

const getAdminOrder = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.orderId)) return sendError(res, 400, "Mã đơn hàng không hợp lệ.", "INVALID_ID");
    const order = await Order.findById(req.params.orderId).select(orderFields)
        .populate("user", "fullName email phone")
        .populate("cancelledBy", "fullName role")
        .lean();
    if (!order) return sendError(res, 404, "Không tìm thấy đơn hàng.", "NOT_FOUND");
    return sendSuccess(res, 200, order);
};

const transitionOrder = async (orderId, currentStatus, status, cancellationReason, actorId) => {
    const updates = { status };
    if (status === "CANCELLED") {
        updates.cancelledBy = actorId;
        updates.cancelledAt = new Date();
        updates.cancellationReason = cancellationReason;
    }
    return Order.findOneAndUpdate(
        { _id: orderId, status: currentStatus },
        { $set: updates },
        { new: true, runValidators: true }
    ).select(orderFields).populate("user", "fullName email").populate("cancelledBy", "fullName role").lean();
};

const updateOrderStatus = async (req, res) => {
    const { orderId } = req.params;
    const { status } = req.body;
    if (!mongoose.isValidObjectId(orderId)) return sendError(res, 400, "Mã đơn hàng không hợp lệ.", "INVALID_ID");
    if (!["CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"].includes(status)) {
        return sendError(res, 400, "Trạng thái đích không hợp lệ.", "VALIDATION_ERROR");
    }

    const current = await Order.findById(orderId).select("status").lean();
    if (!current) return sendError(res, 404, "Không tìm thấy đơn hàng.", "NOT_FOUND");
    const isCancellation = status === "CANCELLED";
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";

    if (isCancellation) {
        if (!["PENDING", "CONFIRMED"].includes(current.status)) {
            return sendError(res, 409, "Chỉ có thể hủy đơn PENDING hoặc CONFIRMED.", "INVALID_TRANSITION");
        }
        if (current.status === "CONFIRMED" && !reason) {
            return sendError(res, 400, "Cần nhập lý do khi hủy đơn CONFIRMED.", "REASON_REQUIRED");
        }
    } else if (nextStatus[current.status] !== status) {
        return sendError(res, 409, "Không thể chuyển đơn hàng lùi hoặc bỏ qua trạng thái.", "INVALID_TRANSITION");
    }

    const order = await transitionOrder(
        orderId,
        current.status,
        status,
        reason || "Quản trị viên yêu cầu hủy đơn",
        req.user.id
    );
    if (!order) return sendError(res, 409, "Đơn hàng vừa được cập nhật. Hãy tải lại danh sách.", "STALE_ORDER");
    return sendSuccess(res, 200, order);
};

const cancelCustomerOrder = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.orderId)) return sendError(res, 400, "Mã đơn hàng không hợp lệ.", "INVALID_ID");
    const reason = typeof req.body.reason === "string" && req.body.reason.trim()
        ? req.body.reason.trim()
        : "Khách hàng yêu cầu hủy đơn";
    const order = await Order.findOneAndUpdate(
        { _id: req.params.orderId, user: req.user.id, status: "PENDING" },
        {
            $set: {
                status: "CANCELLED",
                cancelledBy: req.user.id,
                cancelledAt: new Date(),
                cancellationReason: reason
            }
        },
        { new: true, runValidators: true }
    ).select(orderFields).populate("user", "fullName email").populate("cancelledBy", "fullName role").lean();

    if (!order) {
        const exists = await Order.exists({ _id: req.params.orderId, user: req.user.id });
        if (!exists) return sendError(res, 404, "Không tìm thấy đơn hàng của bạn.", "NOT_FOUND");
        return sendError(res, 409, "Chỉ có thể hủy đơn PENDING.", "INVALID_TRANSITION");
    }
    return sendSuccess(res, 200, order);
};

const {
    ERROR_MESSAGES,
    sendErrorResponse
} = require("../middlewares/authMiddleware");
const {
    OrderServiceError,
    createOrder,
    getOrderById,
    getOrderHistory: getCustomerOrderHistory,
    markOrderReceived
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

const markCustomerOrderReceived = async (req, res) => {
    try {
        const order = await markOrderReceived(req.user.id, req.params.orderId);
        return res.status(200).json(order);
    } catch (error) {
        return handleOrderError(res, error, "mark received");
    }
};

module.exports = {
    getAdminOrders,
    getAdminOrder,
    updateOrderStatus,
    cancelCustomerOrder,
    markCustomerOrderReceived,
    checkout,
    getOrderDetail,
    getOrderHistory
};

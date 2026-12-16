const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");

const MAX_IDEMPOTENCY_KEY_LENGTH = 128;
const MAX_RECIPIENT_NAME_LENGTH = 100;
const MAX_RECIPIENT_PHONE_LENGTH = 30;
const MAX_SHIPPING_ADDRESS_LENGTH = 300;
const MAX_CUSTOMER_NOTE_LENGTH = 500;

const parsePreferredDate = (value) => {
    if (value === undefined || value === null || value === "") {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        return today;
    }
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw validationError("Ngày muốn nhận hoa không hợp lệ.");
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw validationError("Ngày muốn nhận hoa không hợp lệ.");
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (date < today) {
        throw validationError("Ngày muốn nhận hoa không thể là ngày đã qua.");
    }
    return date;
};

class OrderServiceError extends Error {
    constructor(statusCode, code, message, changedItems) {
        super(message);
        this.name = "OrderServiceError";
        this.statusCode = statusCode;
        this.code = code;
        this.changedItems = changedItems;
    }
}

const validationError = (message) =>
    new OrderServiceError(400, "VALIDATION_ERROR", message);

const notFoundError = () =>
    new OrderServiceError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn hàng.");

const conflictError = (code, message, changedItems) =>
    new OrderServiceError(409, code, message, changedItems);

const validateCheckoutPayload = (payload) => {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw validationError("Vui lòng nhập đầy đủ thông tin giao hàng.");
    }

    const recipientName =
        typeof payload.recipientName === "string"
            ? payload.recipientName.trim()
            : "";
    const recipientPhone =
        typeof payload.recipientPhone === "string"
            ? payload.recipientPhone.trim()
            : "";
    const shippingAddress =
        typeof payload.shippingAddress === "string"
            ? payload.shippingAddress.trim()
            : "";
    const customerNote =
        payload.customerNote === undefined || payload.customerNote === null
            ? ""
            : typeof payload.customerNote === "string"
              ? payload.customerNote.trim()
              : null;

    if (
        recipientName.length < 2 ||
        recipientName.length > MAX_RECIPIENT_NAME_LENGTH
    ) {
        throw validationError(
            "Tên người nhận phải có từ 2 đến 100 ký tự."
        );
    }
    if (
        recipientPhone.length < 8 ||
        recipientPhone.length > MAX_RECIPIENT_PHONE_LENGTH
    ) {
        throw validationError(
            "Số điện thoại phải có từ 8 đến 30 ký tự."
        );
    }
    if (
        shippingAddress.length < 5 ||
        shippingAddress.length > MAX_SHIPPING_ADDRESS_LENGTH
    ) {
        throw validationError(
            "Địa chỉ giao hàng phải có từ 5 đến 300 ký tự."
        );
    }
    if (customerNote === null || customerNote.length > MAX_CUSTOMER_NOTE_LENGTH) {
        throw validationError("Ghi chú không được vượt quá 500 ký tự.");
    }

    return {
        recipientName,
        recipientPhone,
        shippingAddress,
        customerNote,
        preferredDate: parsePreferredDate(payload.preferredDate)
    };
};

const validateIdempotencyKey = (idempotencyKey) => {
    if (typeof idempotencyKey !== "string") {
        throw validationError("Thiếu mã Idempotency-Key cho yêu cầu đặt hàng.");
    }

    const normalizedKey = idempotencyKey.trim();
    if (
        normalizedKey.length === 0 ||
        normalizedKey.length > MAX_IDEMPOTENCY_KEY_LENGTH
    ) {
        throw validationError(
            "Idempotency-Key phải có từ 1 đến 128 ký tự."
        );
    }

    return normalizedKey;
};

const getOrderResponse = (order) => ({
    id: String(order._id || order.id),
    items: (order.items || []).map((item) => ({
        productId: item.product ? String(item.product._id || item.product) : null,
        name: item.name,
        image: item.image || item.product?.image || "",
        price: item.price,
        quantity: item.quantity
    })),
    totalAmount: order.totalAmount,
    recipientName: order.recipientName || "",
    recipientPhone: order.recipientPhone || "",
    shippingAddress: order.shippingAddress,
    customerNote: order.customerNote || "",
    preferredDate: order.preferredDate || null,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
});

const matchesCheckoutPayload = (order, payload) =>
    order.recipientName === payload.recipientName &&
    order.recipientPhone === payload.recipientPhone &&
    order.shippingAddress === payload.shippingAddress &&
    (order.customerNote || "") === payload.customerNote &&
    (order.preferredDate ? new Date(order.preferredDate).toISOString().slice(0, 10) : "") ===
        (payload.preferredDate ? payload.preferredDate.toISOString().slice(0, 10) : "");

const getProductsForCart = async (cart, session) => {
    const productIds = [
        ...new Set(cart.items.map((item) => String(item.product)))
    ];
    const products = await Product.find({ _id: { $in: productIds } })
        .select("_id name image price status")
        .session(session)
        .lean();
    return new Map(products.map((product) => [String(product._id), product]));
};

const getChangedItems = (cart, productsById) => {
    const changedItems = [];

    for (const cartItem of cart.items) {
        const productId = String(cartItem.product);
        const product = productsById.get(productId);

        if (!product) {
            changedItems.push({
                productId,
                name: "Hoa không còn tồn tại",
                currentPrice: null,
                reason: "missing"
            });
        } else if (product.status !== "Available") {
            changedItems.push({
                productId,
                name: product.name,
                currentPrice: product.price,
                reason: "unavailable"
            });
        } else if (
            cartItem.reviewedPrice === null ||
            cartItem.reviewedPrice === undefined ||
            cartItem.reviewedPrice !== product.price
        ) {
            changedItems.push({
                productId,
                name: product.name,
                currentPrice: product.price,
                reason: "price_changed"
            });
        }
    }

    return changedItems;
};

const getExistingOrder = (userId, idempotencyKey, session) => {
    let query = Order.findOne({ user: userId, idempotencyKey });
    if (session) {
        query = query.session(session);
    }
    return query.lean();
};

const createOrder = async ({ userId, payload, idempotencyKey }) => {
    const checkoutPayload = validateCheckoutPayload(payload);
    const normalizedKey = validateIdempotencyKey(idempotencyKey);
    const session = await mongoose.startSession();

    try {
        const transactionResult = await session.withTransaction(async () => {
            const existingOrder = await getExistingOrder(
                userId,
                normalizedKey,
                session
            );
            if (existingOrder) {
                if (!matchesCheckoutPayload(existingOrder, checkoutPayload)) {
                    throw conflictError(
                        "IDEMPOTENCY_KEY_REUSED",
                        "Mã yêu cầu này đã được dùng với thông tin giao hàng khác."
                    );
                }
                return {
                    order: getOrderResponse(existingOrder),
                    replayed: true
                };
            }

            const cart = await Cart.findOne({ user: userId }).session(session);
            if (!cart || cart.items.length === 0) {
                throw validationError("Giỏ hàng đang trống.");
            }

            const productsById = await getProductsForCart(cart, session);
            const changedItems = getChangedItems(cart, productsById);
            if (changedItems.length > 0) {
                throw conflictError(
                    "CART_NOT_READY",
                    "Giỏ hàng có hoa đã thay đổi. Vui lòng kiểm tra và xác nhận lại.",
                    changedItems
                );
            }

            const items = cart.items.map((cartItem) => {
                const product = productsById.get(String(cartItem.product));
                return {
                    product: product._id,
                    name: product.name,
                    image: product.image || "",
                    price: product.price,
                    quantity: cartItem.quantity
                };
            });
            const totalAmount = items.reduce(
                (total, item) => total + item.price * item.quantity,
                0
            );
            const order = new Order({
                user: userId,
                items,
                totalAmount,
                ...checkoutPayload,
                idempotencyKey: normalizedKey,
                status: "PENDING"
            });
            await order.save({ session });
            cart.items = [];
            await cart.save({ session });

            return { order: getOrderResponse(order), replayed: false };
        });

        return transactionResult;
    } catch (error) {
        if (error && error.code === 11000) {
            const existingOrder = await getExistingOrder(
                userId,
                normalizedKey
            );
            if (existingOrder) {
                if (!matchesCheckoutPayload(existingOrder, checkoutPayload)) {
                    throw conflictError(
                        "IDEMPOTENCY_KEY_REUSED",
                        "Mã yêu cầu này đã được dùng với thông tin giao hàng khác."
                    );
                }
                return { order: getOrderResponse(existingOrder), replayed: true };
            }
        }

        if (
            error instanceof OrderServiceError ||
            error?.code !== 20 ||
            !/transaction/i.test(error.message || "")
        ) {
            throw error;
        }

        throw new OrderServiceError(
            503,
            "TRANSACTIONS_UNAVAILABLE",
            "Máy chủ chưa hỗ trợ giao dịch đặt hàng. Vui lòng thử lại sau."
        );
    } finally {
        await session.endSession();
    }
};

const getOrderHistory = async (userId) => {
    const orders = await Order.find({ user: userId })
        .populate("items.product", "image")
        .sort({ createdAt: -1, _id: -1 })
        .lean();
    return { orders: orders.map(getOrderResponse) };
};

const getOrderById = async (userId, orderId) => {
    if (!mongoose.isValidObjectId(orderId)) {
        throw notFoundError();
    }

    const order = await Order.findOne({ _id: orderId, user: userId })
        .populate("items.product", "image")
        .lean();
    if (!order) {
        throw notFoundError();
    }
    return getOrderResponse(order);
};

const markOrderReceived = async (userId, orderId) => {
    if (!mongoose.isValidObjectId(orderId)) {
        throw notFoundError();
    }

    const order = await Order.findOneAndUpdate(
        { _id: orderId, user: userId, status: "SHIPPING" },
        { $set: { status: "COMPLETED" } },
        { new: true, runValidators: true }
    ).lean();

    if (!order) {
        const ownedOrder = await Order.findOne({
            _id: orderId,
            user: userId
        }).select("status").lean();
        if (!ownedOrder) {
            throw notFoundError();
        }
        throw conflictError(
            "INVALID_ORDER_TRANSITION",
            "Chỉ có thể xác nhận đã nhận khi đơn hàng đang ở trạng thái đang giao."
        );
    }

    return getOrderResponse(order);
};

module.exports = {
    MAX_IDEMPOTENCY_KEY_LENGTH,
    OrderServiceError,
    createOrder,
    getOrderById,
    getOrderHistory,
    getOrderResponse,
    markOrderReceived,
    validateCheckoutPayload,
    validateIdempotencyKey
};

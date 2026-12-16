const crypto = require("crypto");
const mongoose = require("mongoose");
const CustomFlowerRequest = require("../models/CustomFlowerRequest");
const Product = require("../models/Product");
const User = require("../models/User");
const { getPublicCatalog, isPubliclyVisible } = require("./productService");

const REQUEST_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED", "REJECTED", "CANCELLED"];
const STATUS_TRANSITIONS = {
    PENDING: ["CONFIRMED", "REJECTED"],
    CONFIRMED: ["PREPARING"],
    PREPARING: ["SHIPPING"],
    SHIPPING: ["COMPLETED"]
};
const MAX_REQUEST_CODE_ATTEMPTS = 3;
const requestFields = "_id requestCode customer recipientName recipientPhone shippingAddress items note referenceImages preferredDate status rejectionReason createdAt updatedAt";

class CustomFlowerRequestError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "CustomFlowerRequestError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const validationError = (message) =>
    new CustomFlowerRequestError(400, "VALIDATION_ERROR", message);

const notFoundError = () =>
    new CustomFlowerRequestError(404, "REQUEST_NOT_FOUND", "Không tìm thấy yêu cầu đặt hoa.");

const validateCustomerId = (customerId) => {
    if (!mongoose.isValidObjectId(customerId)) {
        throw new CustomFlowerRequestError(401, "INVALID_SESSION", "Phiên đăng nhập không hợp lệ.");
    }
};

const parsePreferredDate = (value) => {
    if (value === undefined || value === null || value === "") {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        return today;
    }
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw validationError("Ngày mong muốn không hợp lệ.");
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw validationError("Ngày mong muốn không hợp lệ.");
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (date < today) {
        throw validationError("Ngày nhận hoa không thể là ngày đã qua.");
    }
    return date;
};

const validateRequestPayload = (payload) => {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw validationError("Thông tin yêu cầu không hợp lệ.");
    }
    if (!Array.isArray(payload.items) || payload.items.length === 0) {
        throw validationError("Vui lòng chọn ít nhất một loại hoa.");
    }

    const recipientFields = [
        { key: "recipientName", label: "Tên người nhận", min: 2, max: 100 },
        { key: "recipientPhone", label: "Số điện thoại người nhận", min: 8, max: 30 },
        { key: "shippingAddress", label: "Địa chỉ nhận hoa", min: 5, max: 300 }
    ];
    const recipient = {};
    for (const field of recipientFields) {
        const value = payload[field.key];
        if (typeof value !== "string") {
            throw validationError(`${field.label} là bắt buộc.`);
        }
        const trimmedValue = value.trim();
        const length = Array.from(trimmedValue).length;
        if (length < field.min || length > field.max) {
            throw validationError(`${field.label} phải có từ ${field.min} đến ${field.max} ký tự.`);
        }
        recipient[field.key] = trimmedValue;
    }

    const seenProductIds = new Set();
    const items = payload.items.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            throw validationError("Danh sách hoa không hợp lệ.");
        }
        if (!mongoose.isValidObjectId(item.productId)) {
            throw validationError("Mã sản phẩm không hợp lệ.");
        }
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
            throw validationError("Số lượng mỗi loại hoa phải là số nguyên dương.");
        }

        const productId = String(item.productId);
        if (seenProductIds.has(productId)) {
            throw validationError("Mỗi loại hoa chỉ được xuất hiện một lần.");
        }
        seenProductIds.add(productId);
        return { productId, quantity: item.quantity };
    });

    if (payload.note !== undefined && payload.note !== null && typeof payload.note !== "string") {
        throw validationError("Ghi chú không hợp lệ.");
    }
    const referenceImages = payload.referenceImages === undefined ? [] : payload.referenceImages;
    if (!Array.isArray(referenceImages) || referenceImages.length > 3 || referenceImages.some((image) => (
        typeof image !== "string"
        || image.length > 2_800_000
        || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(image)
    ))) {
        throw validationError("Vui lòng tải tối đa 3 ảnh JPG, PNG hoặc WebP, mỗi ảnh không quá 2 MB.");
    }

    return {
        ...recipient,
        items,
        note: typeof payload.note === "string" ? payload.note.trim() : "",
        referenceImages,
        preferredDate: parsePreferredDate(payload.preferredDate)
    };
};

const generateRequestCode = () => {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `CFO-${datePart}-${randomPart}`;
};

const toRequestResponse = (request) => {
    const source = request && typeof request.toObject === "function"
        ? request.toObject()
        : request;
    const customer = source.customer && typeof source.customer === "object"
        && (source.customer.fullName || source.customer.email)
        ? {
            id: String(source.customer._id || source.customer.id),
            fullName: source.customer.fullName || "",
            email: source.customer.email || "",
            phone: source.customer.phone || ""
        }
        : undefined;
    const calculatedSubtotal = (source.items || []).reduce(
        (total, item) => total + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0),
        0
    );
    const subtotal = typeof source.subtotal === "number" && Number.isFinite(source.subtotal)
        ? source.subtotal
        : calculatedSubtotal;
    const serviceFee = typeof source.serviceFee === "number" && Number.isFinite(source.serviceFee)
        ? source.serviceFee
        : Math.round(subtotal * 0.2);
    const totalAmount = typeof source.totalAmount === "number" && Number.isFinite(source.totalAmount)
        ? source.totalAmount
        : subtotal + serviceFee;

    return {
        id: String(source._id || source.id),
        requestCode: source.requestCode,
        recipientName: source.recipientName || "",
        recipientPhone: source.recipientPhone || "",
        shippingAddress: source.shippingAddress || "",
        ...(customer ? { customer } : {}),
        items: (source.items || []).map((item) => ({
            productId: String(item.product?._id || item.product),
            productName: item.productName,
            productImage: item.productImage || "",
            quantity: item.quantity,
            unitPrice: item.unitPrice
        })),
        subtotal,
        serviceFee,
        totalAmount,
        note: source.note || "",
        referenceImages: source.referenceImages || [],
        preferredDate: source.preferredDate || null,
        status: source.status,
        rejectionReason: source.rejectionReason || "",
        createdAt: source.createdAt,
        updatedAt: source.updatedAt
    };
};

const getAvailableFlowers = async ({ q = "", page = 1, limit = 12 } = {}) => {
    const catalog = await getPublicCatalog({
        q,
        page,
        limit,
        productType: "INDIVIDUAL_FLOWER",
        includeDescription: true
    });

    return {
        items: catalog.items.map((flower) => ({
            productId: String(flower._id),
            name: flower.name,
            description: flower.description || "",
            image: flower.image || "",
            unitPrice: flower.price,
            availability: "Available"
        })),
        pagination: catalog.pagination
    };
};

const createRequest = async ({ customerId, payload }) => {
    validateCustomerId(customerId);
    const normalized = validateRequestPayload(payload);
    const productIds = normalized.items.map((item) => item.productId);
    const products = await Product.find({
        _id: { $in: productIds },
        productType: "INDIVIDUAL_FLOWER",
        status: "Available"
    })
        .populate({
            path: "category",
            select: "name status parentCategory",
            populate: { path: "parentCategory", select: "name status" }
        })
        .lean();
    const availableProducts = new Map(
        products
            .filter(isPubliclyVisible)
            .map((product) => [String(product._id), product])
    );

    if (availableProducts.size !== normalized.items.length) {
        throw new CustomFlowerRequestError(
            409,
            "FLOWER_UNAVAILABLE",
            "Một hoặc nhiều loại hoa không còn khả dụng để đặt theo yêu cầu."
        );
    }

    const items = normalized.items.map((item) => {
        const product = availableProducts.get(item.productId);
        return {
            product: product._id,
            productName: product.name,
            productImage: product.image || "",
            quantity: item.quantity,
            unitPrice: product.price
        };
    });
    const subtotal = items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
    const serviceFee = Math.round(subtotal * 0.2);
    const totalAmount = subtotal + serviceFee;

    for (let attempt = 0; attempt < MAX_REQUEST_CODE_ATTEMPTS; attempt += 1) {
        const request = new CustomFlowerRequest({
            requestCode: generateRequestCode(),
            customer: customerId,
            recipientName: normalized.recipientName,
            recipientPhone: normalized.recipientPhone,
            shippingAddress: normalized.shippingAddress,
            items,
            subtotal,
            serviceFee,
            totalAmount,
            note: normalized.note,
            referenceImages: normalized.referenceImages,
            preferredDate: normalized.preferredDate,
            status: "PENDING"
        });

        try {
            await request.save();
            return toRequestResponse(request);
        } catch (error) {
            const isCodeCollision = error.code === 11000
                && (error.keyPattern?.requestCode || error.keyValue?.requestCode);
            if (!isCodeCollision || attempt === MAX_REQUEST_CODE_ATTEMPTS - 1) {
                throw error;
            }
        }
    }

    throw new CustomFlowerRequestError(
        500,
        "REQUEST_CODE_ERROR",
        "Không thể tạo mã yêu cầu. Vui lòng thử lại."
    );
};

const getMyRequests = async ({ customerId, page = 1, limit = 10 }) => {
    validateCustomerId(customerId);
    const filter = { customer: customerId };
    const [requests, total] = await Promise.all([
        CustomFlowerRequest.find(filter)
            .select(requestFields)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        CustomFlowerRequest.countDocuments(filter)
    ]);

    return {
        items: requests.map(toRequestResponse),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    };
};

const getMyRequestById = async ({ customerId, requestId }) => {
    validateCustomerId(customerId);
    if (!mongoose.isValidObjectId(requestId)) {
        throw new CustomFlowerRequestError(400, "INVALID_ID", "Mã yêu cầu không hợp lệ.");
    }

    const request = await CustomFlowerRequest.findOne({
        _id: requestId,
        customer: customerId
    }).select(requestFields).lean();
    if (!request) {
        throw notFoundError();
    }
    return toRequestResponse(request);
};

const updateMyRequestStatus = async ({ customerId, requestId, expectedStatus, status }) => {
    validateCustomerId(customerId);
    if (!mongoose.isValidObjectId(requestId)) {
        throw new CustomFlowerRequestError(400, "INVALID_ID", "Mã yêu cầu không hợp lệ.");
    }

    const request = await CustomFlowerRequest.findOneAndUpdate(
        { _id: requestId, customer: customerId, status: expectedStatus },
        { $set: { status, rejectionReason: "" } },
        { new: true, runValidators: true }
    ).select(requestFields).lean();
    if (request) return toRequestResponse(request);

    const ownedRequest = await CustomFlowerRequest.findOne({ _id: requestId, customer: customerId })
        .select("_id")
        .lean();
    if (!ownedRequest) throw notFoundError();
    throw new CustomFlowerRequestError(
        409,
        "INVALID_TRANSITION",
        "Trạng thái yêu cầu đã thay đổi. Hãy tải lại thông tin."
    );
};

const cancelMyRequest = ({ customerId, requestId }) => updateMyRequestStatus({
    customerId, requestId, expectedStatus: "PENDING", status: "CANCELLED"
});

const confirmMyRequestReceived = ({ customerId, requestId }) => updateMyRequestStatus({
    customerId, requestId, expectedStatus: "SHIPPING", status: "COMPLETED"
});

const getAdminRequests = async ({ search = "", status, page = 1, limit = 10 } = {}) => {
    const filter = {};
    if (status) {
        if (!REQUEST_STATUSES.includes(status)) {
            throw validationError("Trạng thái yêu cầu không hợp lệ.");
        }
        filter.status = status;
    }

    const searchTerm = search.trim();
    if (searchTerm) {
        const pattern = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        const customers = await User.find({
            role: "CUSTOMER",
            $or: [{ fullName: pattern }, { email: pattern }]
        }).select("_id").lean();
        const alternatives = [{ requestCode: pattern }];
        if (customers.length) {
            alternatives.push({ customer: { $in: customers.map((customer) => customer._id) } });
        }
        filter.$or = alternatives;
    }

    const [requests, total] = await Promise.all([
        CustomFlowerRequest.find(filter)
            .select(requestFields)
            .populate("customer", "fullName email phone")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        CustomFlowerRequest.countDocuments(filter)
    ]);

    return {
        items: requests.map(toRequestResponse),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    };
};

const getAdminRequestById = async ({ requestId }) => {
    if (!mongoose.isValidObjectId(requestId)) {
        throw new CustomFlowerRequestError(400, "INVALID_ID", "Mã yêu cầu không hợp lệ.");
    }
    const request = await CustomFlowerRequest.findById(requestId)
        .select(requestFields)
        .populate("customer", "fullName email phone")
        .lean();
    if (!request) {
        throw notFoundError();
    }
    return toRequestResponse(request);
};

const updateRequestStatus = async ({ requestId, status, rejectionReason = "" }) => {
    if (!mongoose.isValidObjectId(requestId)) {
        throw new CustomFlowerRequestError(400, "INVALID_ID", "Mã yêu cầu không hợp lệ.");
    }
    if (!REQUEST_STATUSES.includes(status)) {
        throw validationError("Trạng thái yêu cầu không hợp lệ.");
    }
    if (typeof rejectionReason !== "string") {
        throw validationError("Lý do từ chối không hợp lệ.");
    }
    const reason = rejectionReason.trim();
    if (status === "REJECTED" && !reason) {
        throw new CustomFlowerRequestError(
            400,
            "REASON_REQUIRED",
            "Vui lòng nhập lý do từ chối yêu cầu."
        );
    }

    const current = await CustomFlowerRequest.findById(requestId).select("status").lean();
    if (!current) {
        throw notFoundError();
    }
    if (!STATUS_TRANSITIONS[current.status]?.includes(status)) {
        throw new CustomFlowerRequestError(
            409,
            "INVALID_TRANSITION",
            "Không thể chuyển yêu cầu sang trạng thái đã chọn."
        );
    }

    const updates = {
        status,
        rejectionReason: status === "REJECTED" ? reason : ""
    };
    const request = await CustomFlowerRequest.findOneAndUpdate(
        { _id: requestId, status: current.status },
        { $set: updates },
        { new: true, runValidators: true }
    )
        .select(requestFields)
        .populate("customer", "fullName email phone")
        .lean();
    if (!request) {
        throw new CustomFlowerRequestError(
            409,
            "STALE_REQUEST",
            "Yêu cầu vừa được cập nhật. Hãy tải lại thông tin."
        );
    }
    return toRequestResponse(request);
};

module.exports = {
    CustomFlowerRequestError,
    createRequest,
    cancelMyRequest,
    confirmMyRequestReceived,
    getAdminRequestById,
    getAdminRequests,
    getAvailableFlowers,
    getMyRequestById,
    getMyRequests,
    updateRequestStatus
};

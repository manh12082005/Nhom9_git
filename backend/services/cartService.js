const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const MAX_QUANTITY = 20;

class CartServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "CartServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const validationError = (message) =>
    new CartServiceError(400, "VALIDATION_ERROR", message);

const notFoundError = (code, message) =>
    new CartServiceError(404, code, message);

const conflictError = (code, message) =>
    new CartServiceError(409, code, message);

const validateProductId = (productId) => {
    if (typeof productId !== "string" || !mongoose.isValidObjectId(productId)) {
        throw validationError("Mã hoa không hợp lệ.");
    }
    return new mongoose.Types.ObjectId(productId).toString();
};

const validateQuantity = (quantity) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
        throw validationError("Số lượng phải là số nguyên từ 1 đến 20.");
    }
};

const validateVersion = (version) => {
    if (!Number.isSafeInteger(version) || version < 0) {
        throw validationError("Phiên bản giỏ hàng không hợp lệ.");
    }
};

const assertVersion = (cart, version) => {
    validateVersion(version);
    if (cart.__v !== version) {
        throw conflictError(
            "STALE_CART",
            "Giỏ hàng đã thay đổi. Vui lòng tải lại trước khi thử lại."
        );
    }
};

const getProductsById = async (productIds) => {
    if (productIds.length === 0) {
        return new Map();
    }

    const products = await Product.find({ _id: { $in: productIds } })
        .select("_id name image price status")
        .lean();

    return new Map(products.map((product) => [String(product._id), product]));
};

const createEmptyCartResponse = () => ({
    items: [],
    totalQuantity: 0,
    subtotal: 0,
    total: 0,
    version: 0
});

const toCartResponse = (cart, productsById) => {
    const items = cart.items.map((cartItem) => {
        const productId = String(cartItem.product);
        const product = productsById.get(productId);
        const reviewedPrice = cartItem.reviewedPrice ?? null;

        if (!product) {
            return {
                productId,
                product: null,
                isMissing: true,
                quantity: cartItem.quantity,
                reviewedPrice,
                lineSubtotal: null,
                requiresPriceReview: true
            };
        }

        return {
            productId,
            product: {
                id: String(product._id),
                name: product.name,
                image: product.image,
                price: product.price,
                status: product.status
            },
            isMissing: false,
            quantity: cartItem.quantity,
            reviewedPrice,
            lineSubtotal: product.price * cartItem.quantity,
            requiresPriceReview:
                reviewedPrice === null || reviewedPrice !== product.price
        };
    });

    const hasMissingProduct = items.some((item) => item.isMissing);
    const subtotal = hasMissingProduct
        ? null
        : items.reduce((sum, item) => sum + item.lineSubtotal, 0);

    return {
        items,
        totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal,
        total: subtotal,
        version: cart.__v
    };
};

const getCart = async (userId) => {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
        return createEmptyCartResponse();
    }

    const productIds = [...new Set(cart.items.map((item) => String(item.product)))];
    const productsById = await getProductsById(productIds);
    return toCartResponse(cart, productsById);
};

const saveCart = async (cart) => {
    try {
        await cart.save();
    } catch (error) {
        if (error && error.name === "VersionError") {
            throw conflictError(
                "STALE_CART",
                "Giỏ hàng đã thay đổi. Vui lòng tải lại trước khi thử lại."
            );
        }
        throw error;
    }
};

const addItem = async (userId, { productId, quantity }) => {
    const normalizedProductId = validateProductId(productId);
    validateQuantity(quantity);

    const product = await Product.findById(normalizedProductId)
        .select("_id price status")
        .lean();
    if (!product) {
        throw notFoundError("PRODUCT_NOT_FOUND", "Không tìm thấy hoa.");
    }
    if (product.status !== "Available") {
        throw conflictError(
            "PRODUCT_UNAVAILABLE",
            "Hoa hiện không có sẵn để thêm vào giỏ."
        );
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
        let cart = await Cart.findOne({ user: userId });
        if (!cart) {
            cart = new Cart({ user: userId, items: [] });
        }

        const existingItem = cart.items.find(
            (item) => String(item.product) === normalizedProductId
        );
        if (existingItem) {
            if (existingItem.quantity + quantity > MAX_QUANTITY) {
                throw validationError("Tổng số lượng hoa này không được vượt quá 20.");
            }
            existingItem.quantity += quantity;
        } else {
            cart.items.push({
                product: normalizedProductId,
                quantity,
                reviewedPrice: product.price
            });
        }

        try {
            await saveCart(cart);
            return getCart(userId);
        } catch (error) {
            if (error && error.code === 11000) {
                if (attempt === 0) {
                    continue;
                }
                throw conflictError(
                    "STALE_CART",
                    "Giỏ hàng vừa được tạo ở một yêu cầu khác. Vui lòng tải lại."
                );
            }
            throw error;
        }
    }

    throw conflictError("STALE_CART", "Không thể cập nhật giỏ. Vui lòng thử lại.");
};

const getOwnedCartItem = async (userId, productId) => {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
        throw notFoundError(
            "CART_ITEM_NOT_FOUND",
            "Không tìm thấy sản phẩm trong giỏ."
        );
    }

    const cartItem = cart.items.find(
        (item) => String(item.product) === productId
    );
    if (!cartItem) {
        throw notFoundError(
            "CART_ITEM_NOT_FOUND",
            "Không tìm thấy sản phẩm trong giỏ."
        );
    }

    return { cart, cartItem };
};

const updateQuantity = async (userId, productId, { quantity, version }) => {
    productId = validateProductId(productId);
    validateQuantity(quantity);
    const { cart, cartItem } = await getOwnedCartItem(userId, productId);
    assertVersion(cart, version);

    cartItem.quantity = quantity;
    await saveCart(cart);
    return getCart(userId);
};

const removeItem = async (userId, productId, { version }) => {
    productId = validateProductId(productId);
    const { cart } = await getOwnedCartItem(userId, productId);
    assertVersion(cart, version);

    cart.items = cart.items.filter(
        (item) => String(item.product) !== productId
    );
    await saveCart(cart);
    return getCart(userId);
};

const confirmPrice = async (userId, productId, { version }) => {
    productId = validateProductId(productId);
    const { cart, cartItem } = await getOwnedCartItem(userId, productId);
    assertVersion(cart, version);

    const product = await Product.findById(productId)
        .select("_id price")
        .lean();
    if (!product) {
        throw notFoundError("PRODUCT_NOT_FOUND", "Không tìm thấy hoa.");
    }

    cartItem.reviewedPrice = product.price;
    await saveCart(cart);
    return getCart(userId);
};

module.exports = {
    MAX_QUANTITY,
    CartServiceError,
    addItem,
    confirmPrice,
    createEmptyCartResponse,
    getCart,
    removeItem,
    toCartResponse,
    updateQuantity,
    validateProductId,
    validateQuantity,
    validateVersion
};

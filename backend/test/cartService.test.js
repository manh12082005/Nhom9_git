const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const cartService = require("../services/cartService");

const userId = new mongoose.Types.ObjectId().toString();
const roseId = new mongoose.Types.ObjectId().toString();
const lilyId = new mongoose.Types.ObjectId().toString();

const createProduct = (id, overrides = {}) => ({
    _id: id,
    name: "Rose bouquet",
    image: "/uploads/rose.jpg",
    price: 250000,
    status: "Available",
    stock: 5,
    ...overrides
});

const stubCartModels = (t, { carts = [], products = [], saveError } = {}) => {
    const originalCartFindOne = Cart.findOne;
    const originalCartSave = Cart.prototype.save;
    const originalProductFind = Product.find;
    const originalProductFindById = Product.findById;
    const cartsByUser = new Map(carts.map((cart) => [String(cart.user), cart]));
    const productsById = new Map(
        products.map((product) => [String(product._id), product])
    );

    Cart.findOne = async ({ user }) => cartsByUser.get(String(user)) || null;
    Cart.prototype.save = async function saveCart() {
        if (saveError) {
            throw saveError;
        }
        this.__v = Number.isSafeInteger(this.__v) ? this.__v + 1 : 1;
        cartsByUser.set(String(this.user), this);
        return this;
    };
    Product.findById = (id) => ({
        select() {
            return this;
        },
        lean: async () => productsById.get(String(id)) || null
    });
    Product.find = ({ _id }) => ({
        select() {
            return this;
        },
        lean: async () => _id.$in
            .map((id) => productsById.get(String(id)))
            .filter(Boolean)
    });

    t.after(() => {
        Cart.findOne = originalCartFindOne;
        Cart.prototype.save = originalCartSave;
        Product.find = originalProductFind;
        Product.findById = originalProductFindById;
    });

    return { cartsByUser, productsById };
};

const createCart = (items, version = 0) => {
    const cart = new Cart({ user: userId, items });
    cart.__v = version;
    return cart;
};

test("cart schema enforces quantity limit and optimistic concurrency", () => {
    assert.equal(Cart.schema.options.optimisticConcurrency, true);

    const quantityPath = Cart.schema.path("items").schema.path("quantity");
    assert.equal(quantityPath.options.max, 20);
});

test("getCart returns an empty cart when the customer has no cart", async (t) => {
    stubCartModels(t);

    assert.deepEqual(await cartService.getCart(userId), {
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        total: 0,
        version: 0
    });
});

test("getCart calculates totals from current server prices and omits stock", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 2, reviewedPrice: 200000 },
        { product: lilyId, quantity: 1, reviewedPrice: 300000 }
    ], 4);
    stubCartModels(t, {
        carts: [cart],
        products: [
            createProduct(roseId, { price: 250000 }),
            createProduct(lilyId, { name: "Lily bouquet", price: 300000 })
        ]
    });

    const result = await cartService.getCart(userId);

    assert.equal(result.totalQuantity, 3);
    assert.equal(result.subtotal, 800000);
    assert.equal(result.total, 800000);
    assert.equal(result.version, 4);
    assert.equal(result.items[0].lineSubtotal, 500000);
    assert.equal(result.items[0].requiresPriceReview, true);
    assert.equal(result.items[1].requiresPriceReview, false);
    assert.equal("stock" in result.items[0].product, false);
});

test("getCart preserves a deleted-product line and avoids returning a false total", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 2, reviewedPrice: 250000 },
        { product: lilyId, quantity: 1, reviewedPrice: 300000 }
    ]);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId)]
    });

    const result = await cartService.getCart(userId);
    const missingItem = result.items.find((item) => item.productId === lilyId);

    assert.equal(missingItem.product, null);
    assert.equal(missingItem.isMissing, true);
    assert.equal(missingItem.lineSubtotal, null);
    assert.equal(missingItem.requiresPriceReview, true);
    assert.equal(result.subtotal, null);
    assert.equal(result.total, null);
});

test("addItem creates a server-priced line for an available product", async (t) => {
    stubCartModels(t, { products: [createProduct(roseId)] });

    const result = await cartService.addItem(userId, {
        productId: roseId,
        quantity: 2
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].reviewedPrice, 250000);
    assert.equal(result.items[0].quantity, 2);
    assert.equal(result.items[0].requiresPriceReview, false);
});

test("adding an existing product increments quantity without confirming a changed price", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 2, reviewedPrice: 200000 }
    ]);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId, { price: 250000 })]
    });

    const result = await cartService.addItem(userId, {
        productId: roseId,
        quantity: 1
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].quantity, 3);
    assert.equal(result.items[0].reviewedPrice, 200000);
    assert.equal(result.items[0].requiresPriceReview, true);
});

test("addItem rejects quantities that exceed the per-line limit", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 19, reviewedPrice: 250000 }
    ]);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId)]
    });

    await assert.rejects(
        cartService.addItem(userId, { productId: roseId, quantity: 2 }),
        { statusCode: 400, code: "VALIDATION_ERROR" }
    );
});

test("addItem rejects unavailable and missing products with distinct errors", async (t) => {
    stubCartModels(t, {
        products: [createProduct(roseId, { status: "Unavailable" })]
    });

    await assert.rejects(
        cartService.addItem(userId, { productId: roseId, quantity: 1 }),
        { statusCode: 409, code: "PRODUCT_UNAVAILABLE" }
    );
    await assert.rejects(
        cartService.addItem(userId, { productId: lilyId, quantity: 1 }),
        { statusCode: 404, code: "PRODUCT_NOT_FOUND" }
    );
});

test("updateQuantity rejects a stale version without changing the cart", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 1, reviewedPrice: 250000 }
    ], 2);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId)]
    });

    await assert.rejects(
        cartService.updateQuantity(userId, roseId, { quantity: 3, version: 1 }),
        { statusCode: 409, code: "STALE_CART" }
    );
    assert.equal(cart.items[0].quantity, 1);
});

test("a customer cannot read or mutate another customer's cart", async (t) => {
    const anotherCustomerId = new mongoose.Types.ObjectId().toString();
    const cart = createCart([
        { product: roseId, quantity: 1, reviewedPrice: 250000 }
    ]);
    stubCartModels(t, { carts: [cart] });

    assert.deepEqual(await cartService.getCart(anotherCustomerId), {
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        total: 0,
        version: 0
    });
    await assert.rejects(
        cartService.removeItem(anotherCustomerId, roseId, { version: 0 }),
        { statusCode: 404, code: "CART_ITEM_NOT_FOUND" }
    );
});

test("confirmPrice records the current database price", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 1, reviewedPrice: 200000 }
    ]);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId, { price: 250000 })]
    });

    const result = await cartService.confirmPrice(userId, roseId, { version: 0 });

    assert.equal(result.items[0].reviewedPrice, 250000);
    assert.equal(result.items[0].requiresPriceReview, false);
});

test("removeItem can remove a line whose product reference no longer resolves", async (t) => {
    const cart = createCart([
        { product: lilyId, quantity: 1, reviewedPrice: 300000 }
    ]);
    stubCartModels(t, { carts: [cart] });

    const result = await cartService.removeItem(userId, lilyId, { version: 0 });

    assert.deepEqual(result.items, []);
    assert.equal(result.subtotal, 0);
});

test("concurrent saves map Mongoose VersionError to a Cart conflict", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 1, reviewedPrice: 250000 }
    ]);
    stubCartModels(t, {
        carts: [cart],
        products: [createProduct(roseId)],
        saveError: Object.assign(new Error("stale save"), { name: "VersionError" })
    });

    await assert.rejects(
        cartService.updateQuantity(userId, roseId, { quantity: 2, version: 0 }),
        { statusCode: 409, code: "STALE_CART" }
    );
});

test("quantity validation rejects non-integers and out-of-range values", () => {
    for (const quantity of [null, "2", 1.5, 0, -1, 21]) {
        assert.throws(
            () => cartService.validateQuantity(quantity),
            { statusCode: 400, code: "VALIDATION_ERROR" }
        );
    }
});

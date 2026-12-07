const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const orderService = require("../services/orderService");

const userId = new mongoose.Types.ObjectId();
const otherUserId = new mongoose.Types.ObjectId();
const roseId = new mongoose.Types.ObjectId();
const lilyId = new mongoose.Types.ObjectId();
const checkoutPayload = {
    recipientName: "  Nguyen An  ",
    recipientPhone: " 0901234567 ",
    shippingAddress: "  10 Flower Street, Ha Noi  "
};

const createCart = (items) => new Cart({ user: userId, items });

const createProduct = (id, overrides = {}) => ({
    _id: id,
    name: "Rose bouquet",
    price: 250000,
    status: "Available",
    ...overrides
});

const createOrder = (overrides = {}) => ({
    _id: new mongoose.Types.ObjectId(),
    user: userId,
    items: [{
        product: roseId,
        name: "Rose bouquet",
        price: 250000,
        quantity: 2
    }],
    totalAmount: 500000,
    recipientName: "Nguyen An",
    recipientPhone: "0901234567",
    shippingAddress: "10 Flower Street, Ha Noi",
    idempotencyKey: "checkout-key-1",
    status: "PENDING",
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    ...overrides
});

const stubOrderModels = (
    t,
    {
        cart = createCart([
            { product: roseId, quantity: 2, reviewedPrice: 250000 }
        ]),
        products = [createProduct(roseId)],
        orders = [],
        duplicateOnSave = null,
        transactionError = null
    } = {}
) => {
    const originals = {
        cartFindOne: Cart.findOne,
        orderFind: Order.find,
        orderFindOne: Order.findOne,
        orderSave: Order.prototype.save,
        productFind: Product.find,
        startSession: mongoose.startSession
    };
    const state = {
        orders: [...orders],
        productMap: new Map(products.map((product) => [String(product._id), product])),
        cart,
        duplicateOnSave,
        transactionError,
        sessionStarted: false,
        sessionEnded: false,
        cartQuery: null,
        orderFindQuery: null,
        orderFindOneQueries: [],
        orderSort: null
    };

    const findMatchingOrder = (filter) =>
        state.orders.find((order) =>
            Object.entries(filter).every(([key, value]) => {
                if (key === "_id" || key === "user") {
                    return String(order[key]) === String(value);
                }
                return order[key] === value;
            })
        ) || null;

    Cart.findOne = (filter) => ({
        session: async () => {
            state.cartQuery = filter;
            return state.cart && String(state.cart.user) === String(filter.user)
                ? state.cart
                : null;
        }
    });

    Product.find = ({ _id }) => ({
        select() {
            return this;
        },
        session() {
            return this;
        },
        lean: async () =>
            _id.$in
                .map((id) => state.productMap.get(String(id)))
                .filter(Boolean)
    });

    Order.findOne = (filter) => {
        state.orderFindOneQueries.push(filter);
        return {
            session() {
                return this;
            },
            lean: async () => findMatchingOrder(filter)
        };
    };

    Order.find = (filter) => {
        state.orderFindQuery = filter;
        return {
            sort(sort) {
                state.orderSort = sort;
                return this;
            },
            lean: async () =>
                state.orders
                    .filter((order) => String(order.user) === String(filter.user))
                    .sort((left, right) => right.createdAt - left.createdAt)
        };
    };

    Order.prototype.save = async function saveOrder({ session }) {
        if (state.duplicateOnSave) {
            state.orders.push(state.duplicateOnSave);
            throw Object.assign(new Error("duplicate key"), { code: 11000 });
        }

        const now = new Date();
        this.createdAt = now;
        this.updatedAt = now;
        session.stagedOrder = this.toObject({ depopulate: true });
        return this;
    };

    mongoose.startSession = async () => {
        state.sessionStarted = true;
        return {
            stagedOrder: null,
            async withTransaction(callback) {
                const result = await callback();
                if (state.transactionError) {
                    throw state.transactionError;
                }
                if (this.stagedOrder) {
                    state.orders.push(this.stagedOrder);
                }
                return result;
            },
            async endSession() {
                state.sessionEnded = true;
            }
        };
    };

    t.after(() => {
        Cart.findOne = originals.cartFindOne;
        Order.find = originals.orderFind;
        Order.findOne = originals.orderFindOne;
        Order.prototype.save = originals.orderSave;
        Product.find = originals.productFind;
        mongoose.startSession = originals.startSession;
    });

    return state;
};

test("Order schema stores reviewed checkout address and a partial unique idempotency index", () => {
    assert.equal(Order.schema.path("recipientName").instance, "String");
    assert.equal(Order.schema.path("recipientPhone").instance, "String");
    assert.equal(Order.schema.path("idempotencyKey").options.maxlength, 128);

    const idempotencyIndex = Order.schema.indexes().find(
        ([fields]) => fields.user === 1 && fields.idempotencyKey === 1
    );
    assert.ok(idempotencyIndex);
    assert.equal(idempotencyIndex[1].unique, true);
    assert.deepEqual(idempotencyIndex[1].partialFilterExpression, {
        idempotencyKey: { $exists: true }
    });
});

test("checkout trims and validates delivery details and idempotency keys", () => {
    assert.deepEqual(
        orderService.validateCheckoutPayload(checkoutPayload),
        {
            recipientName: "Nguyen An",
            recipientPhone: "0901234567",
            shippingAddress: "10 Flower Street, Ha Noi"
        }
    );

    for (const payload of [
        {},
        { recipientName: "A", recipientPhone: "0901234567", shippingAddress: "12 Main" },
        { recipientName: "Nguyen An", recipientPhone: "123", shippingAddress: "12 Main" },
        { recipientName: "Nguyen An", recipientPhone: "0901234567", shippingAddress: "x" }
    ]) {
        assert.throws(
            () => orderService.validateCheckoutPayload(payload),
            { statusCode: 400, code: "VALIDATION_ERROR" }
        );
    }

    assert.throws(
        () => orderService.validateIdempotencyKey(" "),
        { statusCode: 400, code: "VALIDATION_ERROR" }
    );
    assert.throws(
        () => orderService.validateIdempotencyKey("x".repeat(129)),
        { statusCode: 400, code: "VALIDATION_ERROR" }
    );
});

test("checkout rejects an empty cart without creating an order", async (t) => {
    const state = stubOrderModels(t, { cart: createCart([]) });

    await assert.rejects(
        orderService.createOrder({
            userId,
            payload: checkoutPayload,
            idempotencyKey: "checkout-key-1"
        }),
        { statusCode: 400, code: "VALIDATION_ERROR" }
    );
    assert.equal(state.orders.length, 0);
    assert.equal(state.sessionEnded, true);
});

test("checkout rejects missing, unavailable, and stale-price cart lines", async (t) => {
    const cases = [
        {
            cartItems: [{ product: lilyId, quantity: 1, reviewedPrice: 100000 }],
            products: [],
            reason: "missing"
        },
        {
            cartItems: [{ product: roseId, quantity: 1, reviewedPrice: 250000 }],
            products: [createProduct(roseId, { status: "Unavailable" })],
            reason: "unavailable"
        },
        {
            cartItems: [{ product: roseId, quantity: 1, reviewedPrice: 200000 }],
            products: [createProduct(roseId)],
            reason: "price_changed"
        }
    ];

    for (const scenario of cases) {
        const state = stubOrderModels(t, {
            cart: createCart(scenario.cartItems),
            products: scenario.products
        });

        await assert.rejects(
            orderService.createOrder({
                userId,
                payload: checkoutPayload,
                idempotencyKey: `key-${scenario.reason}`
            }),
            (error) => {
                assert.equal(error.statusCode, 409);
                assert.equal(error.code, "CART_NOT_READY");
                assert.equal(error.changedItems[0].reason, scenario.reason);
                return true;
            }
        );
        assert.equal(state.orders.length, 0);
    }
});

test("checkout snapshots current server data and leaves the cart unchanged", async (t) => {
    const cart = createCart([
        { product: roseId, quantity: 2, reviewedPrice: 250000 },
        { product: lilyId, quantity: 1, reviewedPrice: 175000 }
    ]);
    const initialCartItems = cart.items.map((item) => ({
        product: String(item.product),
        quantity: item.quantity,
        reviewedPrice: item.reviewedPrice
    }));
    const state = stubOrderModels(t, {
        cart,
        products: [
            createProduct(roseId, { name: "Red roses", price: 250000 }),
            createProduct(lilyId, { name: "White lilies", price: 175000 })
        ]
    });

    const result = await orderService.createOrder({
        userId,
        payload: checkoutPayload,
        idempotencyKey: "checkout-key-1"
    });

    assert.equal(result.replayed, false);
    assert.equal(result.order.status, "PENDING");
    assert.equal(result.order.totalAmount, 675000);
    assert.deepEqual(
        result.order.items.map(({ name, price, quantity }) => ({
            name,
            price,
            quantity
        })),
        [
            { name: "Red roses", price: 250000, quantity: 2 },
            { name: "White lilies", price: 175000, quantity: 1 }
        ]
    );
    assert.deepEqual(
        cart.items.map((item) => ({
            product: String(item.product),
            quantity: item.quantity,
            reviewedPrice: item.reviewedPrice
        })),
        initialCartItems
    );
    assert.equal(state.orders.length, 1);
    assert.deepEqual(state.cartQuery, { user: userId });
});

test("checkout replays the same key and payload but rejects a changed payload", async (t) => {
    const state = stubOrderModels(t);
    const first = await orderService.createOrder({
        userId,
        payload: checkoutPayload,
        idempotencyKey: "checkout-key-1"
    });
    const replay = await orderService.createOrder({
        userId,
        payload: checkoutPayload,
        idempotencyKey: "checkout-key-1"
    });

    assert.equal(replay.replayed, true);
    assert.equal(replay.order.id, first.order.id);
    assert.equal(state.orders.length, 1);
    await assert.rejects(
        orderService.createOrder({
            userId,
            payload: { ...checkoutPayload, recipientPhone: "0907654321" },
            idempotencyKey: "checkout-key-1"
        }),
        { statusCode: 409, code: "IDEMPOTENCY_KEY_REUSED" }
    );
    assert.equal(state.orders.length, 1);
});

test("a concurrent duplicate-key insert returns the committed order", async (t) => {
    const existingOrder = createOrder({
        recipientName: "Nguyen An",
        recipientPhone: "0901234567",
        shippingAddress: "10 Flower Street, Ha Noi"
    });
    const state = stubOrderModels(t, { duplicateOnSave: existingOrder });

    const result = await orderService.createOrder({
        userId,
        payload: checkoutPayload,
        idempotencyKey: "checkout-key-1"
    });

    assert.equal(result.replayed, true);
    assert.equal(result.order.id, String(existingOrder._id));
    assert.equal(state.orders.length, 1);
});

test("transaction failure leaves no partial order and reports unsupported transactions", async (t) => {
    const transactionError = Object.assign(
        new Error("Transaction numbers are only allowed on a replica set member or mongos"),
        { code: 20 }
    );
    const state = stubOrderModels(t, { transactionError });

    await assert.rejects(
        orderService.createOrder({
            userId,
            payload: checkoutPayload,
            idempotencyKey: "checkout-key-1"
        }),
        { statusCode: 503, code: "TRANSACTIONS_UNAVAILABLE" }
    );
    assert.equal(state.orders.length, 0);
    assert.deepEqual(state.cart.items.map((item) => item.quantity), [2]);
    assert.equal(state.sessionEnded, true);
});

test("history is scoped to the customer and returns latest status and snapshots", async (t) => {
    const olderOrder = createOrder({ createdAt: new Date("2026-12-01T10:00:00Z") });
    const newerOrder = createOrder({
        _id: new mongoose.Types.ObjectId(),
        status: "SHIPPING",
        createdAt: new Date("2026-12-02T10:00:00Z")
    });
    const state = stubOrderModels(t, {
        orders: [olderOrder, newerOrder, createOrder({ user: otherUserId })]
    });

    const result = await orderService.getOrderHistory(userId);

    assert.deepEqual(state.orderFindQuery, { user: userId });
    assert.deepEqual(state.orderSort, { createdAt: -1, _id: -1 });
    assert.deepEqual(result.orders.map((order) => order.status), ["SHIPPING", "PENDING"]);
    assert.equal(result.orders[0].items[0].name, "Rose bouquet");
});

test("order detail hides foreign, missing, and malformed ids behind the same 404", async (t) => {
    const ownedOrder = createOrder();
    const state = stubOrderModels(t, { orders: [ownedOrder] });

    const order = await orderService.getOrderById(userId, String(ownedOrder._id));
    assert.equal(order.id, String(ownedOrder._id));
    assert.deepEqual(state.orderFindOneQueries.at(-1), {
        _id: String(ownedOrder._id),
        user: userId
    });
    await assert.rejects(
        orderService.getOrderById(otherUserId, String(ownedOrder._id)),
        { statusCode: 404, code: "ORDER_NOT_FOUND" }
    );
    await assert.rejects(
        orderService.getOrderById(userId, "not-an-object-id"),
        { statusCode: 404, code: "ORDER_NOT_FOUND" }
    );
});

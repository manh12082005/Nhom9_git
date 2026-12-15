const test = require("node:test");
const assert = require("node:assert/strict");
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const CustomFlowerRequest = require("../models/CustomFlowerRequest");
const { getAdminDashboard } = require("../controllers/adminDashboardController");

const createMockRes = () => ({
    statusCode: 200,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(payload) {
        this.body = payload;
        return this;
    }
});

const stubDashboardModels = (t, {
    pendingRequests = 3,
    revenue = 1250000,
    customRequestValue = 420000
} = {}) => {
    const originals = {
        productCountDocuments: Product.countDocuments,
        orderAggregate: Order.aggregate,
        userCountDocuments: User.countDocuments,
        requestCountDocuments: CustomFlowerRequest.countDocuments,
        requestAggregate: CustomFlowerRequest.aggregate
    };
    Product.countDocuments = async (filter) => filter.availability === "AVAILABLE" ? 7 : 2;
    Order.aggregate = async (pipeline) => {
        if (pipeline[0]?.$match) {
            assert.deepEqual(pipeline[0], { $match: { status: "COMPLETED" } });
            assert.deepEqual(pipeline[1], {
                $group: { _id: null, total: { $sum: "$totalAmount" } }
            });
            if (revenue instanceof Error) throw revenue;
            return revenue === 0 ? [] : [{ _id: null, total: revenue }];
        }
        return [
            { _id: "PENDING", count: 4 },
            { _id: "COMPLETED", count: 6 }
        ];
    };
    CustomFlowerRequest.aggregate = async (pipeline) => {
        assert.deepEqual(pipeline[0], { $match: { status: "COMPLETED" } });
        assert.deepEqual(pipeline[1].$project.requestValue.$sum.$map.in, {
            $multiply: ["$$item.unitPrice", "$$item.quantity"]
        });
        if (customRequestValue instanceof Error) throw customRequestValue;
        return customRequestValue === 0 ? [] : [{ _id: null, total: customRequestValue }];
    };
    User.countDocuments = async (filter) => filter.status === "ACTIVE" ? 8 : 1;
    CustomFlowerRequest.countDocuments = async (filter) => {
        assert.deepEqual(filter, { status: "PENDING" });
        if (pendingRequests instanceof Error) throw pendingRequests;
        return pendingRequests;
    };
    t.after(() => {
        Product.countDocuments = originals.productCountDocuments;
        Order.aggregate = originals.orderAggregate;
        User.countDocuments = originals.userCountDocuments;
        CustomFlowerRequest.countDocuments = originals.requestCountDocuments;
        CustomFlowerRequest.aggregate = originals.requestAggregate;
    });
};

test("dashboard includes the pending custom flower request count", async (t) => {
    stubDashboardModels(t, { pendingRequests: 3 });
    const res = createMockRes();

    await getAdminDashboard({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.customFlowerRequests.PENDING, 3);
    assert.deepEqual(res.body.data.revenue, {
        deliveredOrders: 1250000,
        completedCustomRequests: 420000,
        total: 1670000
    });
    assert.deepEqual(res.body.data.orders, {
        PENDING: 4,
        CONFIRMED: 0,
        SHIPPING: 0,
        COMPLETED: 6,
        CANCELLED: 0
    });
});

test("dashboard reports zero revenue when there are no completed orders", async (t) => {
    stubDashboardModels(t, { revenue: 0, customRequestValue: 0 });
    const res = createMockRes();

    await getAdminDashboard({}, res);

    assert.deepEqual(res.body.data.revenue, {
        deliveredOrders: 0,
        completedCustomRequests: 0,
        total: 0
    });
});

test("revenue metric failure does not affect dashboard operational metrics", async (t) => {
    stubDashboardModels(t, { revenue: new Error("aggregation unavailable") });
    const originalConsoleError = console.error;
    console.error = () => {};
    t.after(() => {
        console.error = originalConsoleError;
    });
    const res = createMockRes();

    await getAdminDashboard({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.revenue.deliveredOrders, null);
    assert.equal(res.body.data.revenue.completedCustomRequests, 420000);
    assert.equal(res.body.data.revenue.total, null);
    assert.equal(res.body.data.orders.COMPLETED, 6);
});

test("custom request value failure preserves the delivered order component", async (t) => {
    stubDashboardModels(t, { customRequestValue: new Error("custom request aggregation unavailable") });
    const originalConsoleError = console.error;
    console.error = () => {};
    t.after(() => {
        console.error = originalConsoleError;
    });
    const res = createMockRes();

    await getAdminDashboard({}, res);

    assert.equal(res.body.data.revenue.deliveredOrders, 1250000);
    assert.equal(res.body.data.revenue.completedCustomRequests, null);
    assert.equal(res.body.data.revenue.total, null);
});

test("dashboard keeps operational metrics when pending request count fails", async (t) => {
    stubDashboardModels(t, { pendingRequests: new Error("collection unavailable") });
    const originalConsoleError = console.error;
    console.error = () => {};
    t.after(() => {
        console.error = originalConsoleError;
    });
    const res = createMockRes();

    await getAdminDashboard({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.products.AVAILABLE, 7);
    assert.equal(res.body.data.customFlowerRequests.PENDING, null);
});

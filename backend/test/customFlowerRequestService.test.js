const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const CustomFlowerRequest = require("../models/CustomFlowerRequest");
const User = require("../models/User");
const customFlowerRequestService = require("../services/customFlowerRequestService");

const customerId = new mongoose.Types.ObjectId();
const flowerId = new mongoose.Types.ObjectId();
const requestId = new mongoose.Types.ObjectId();

const availableFlower = {
    _id: flowerId,
    name: "Hoa hồng đỏ",
    description: "Hoa hồng tươi",
    image: "/uploads/red-rose.jpg",
    price: 25000,
    productType: "INDIVIDUAL_FLOWER",
    status: "Available",
    availability: "AVAILABLE",
    category: { _id: new mongoose.Types.ObjectId(), name: "Hoa lẻ", status: "Active" }
};

const stubProducts = (t, products) => {
    const originalFind = Product.find;
    let query;
    Product.find = (filter) => {
        query = filter;
        return {
            populate() {
                return this;
            },
            lean: async () => products
        };
    };
    t.after(() => {
        Product.find = originalFind;
    });
    return () => query;
};

test("createRequest uses authenticated customer and database product snapshots", async (t) => {
    const getProductQuery = stubProducts(t, [availableFlower]);
    const originalSave = CustomFlowerRequest.prototype.save;
    let savedRequest;
    CustomFlowerRequest.prototype.save = async function save() {
        this._id = requestId;
        this.createdAt = new Date("2026-12-14T08:00:00.000Z");
        this.updatedAt = this.createdAt;
        savedRequest = this;
        return this;
    };
    t.after(() => {
        CustomFlowerRequest.prototype.save = originalSave;
    });

    const result = await customFlowerRequestService.createRequest({
        customerId: String(customerId),
        payload: {
            items: [{
                productId: String(flowerId),
                quantity: 3,
                productName: "Tên giả từ client",
                unitPrice: 1
            }],
            note: "  Bó gọn giúp tôi  ",
            preferredDate: "2026-12-20"
        }
    });

    assert.equal(getProductQuery().productType, "INDIVIDUAL_FLOWER");
    assert.equal(String(savedRequest.customer), String(customerId));
    assert.equal(savedRequest.status, "PENDING");
    assert.equal(savedRequest.note, "Bó gọn giúp tôi");
    assert.equal(savedRequest.items[0].productName, "Hoa hồng đỏ");
    assert.equal(savedRequest.items[0].unitPrice, 25000);
    assert.equal(savedRequest.items[0].quantity, 3);
    assert.equal(result.requestCode.startsWith("CFO-20261214-"), true);
    assert.equal(result.items[0].productName, "Hoa hồng đỏ");
});

test("createRequest retries when a generated request code collides", async (t) => {
    stubProducts(t, [availableFlower]);
    const originalSave = CustomFlowerRequest.prototype.save;
    let attempts = 0;
    CustomFlowerRequest.prototype.save = async function save() {
        attempts += 1;
        if (attempts === 1) {
            const error = new Error("duplicate request code");
            error.code = 11000;
            error.keyPattern = { requestCode: 1 };
            throw error;
        }
        this._id = requestId;
        this.createdAt = new Date();
        this.updatedAt = this.createdAt;
        return this;
    };
    t.after(() => {
        CustomFlowerRequest.prototype.save = originalSave;
    });

    const result = await customFlowerRequestService.createRequest({
        customerId: String(customerId),
        payload: { items: [{ productId: String(flowerId), quantity: 1 }] }
    });

    assert.equal(attempts, 2);
    assert.match(result.requestCode, /^CFO-\d{8}-[A-F0-9]{6}$/);
});

test("createRequest rejects empty, duplicate, invalid, and non-positive flower items", async () => {
    const invalidPayloads = [
        { items: [] },
        { items: [{ productId: String(flowerId), quantity: 1 }, { productId: String(flowerId), quantity: 2 }] },
        { items: [{ productId: "not-an-object-id", quantity: 1 }] },
        { items: [{ productId: String(flowerId), quantity: 1.5 }] },
        { items: [{ productId: String(flowerId), quantity: 0 }] }
    ];

    for (const payload of invalidPayloads) {
        await assert.rejects(
            customFlowerRequestService.createRequest({ customerId: String(customerId), payload }),
            (error) => error.statusCode === 400
        );
    }
});

test("createRequest refuses unavailable or non-individual flowers", async (t) => {
    const unavailableFlower = { ...availableFlower, availability: "UNAVAILABLE" };
    stubProducts(t, [unavailableFlower]);

    await assert.rejects(
        customFlowerRequestService.createRequest({
            customerId: String(customerId),
            payload: { items: [{ productId: String(flowerId), quantity: 1 }] }
        }),
        (error) => error.statusCode === 409
    );
});

test("getMyRequestById scopes its query to the authenticated customer", async (t) => {
    const originalFindOne = CustomFlowerRequest.findOne;
    let query;
    CustomFlowerRequest.findOne = (filter) => {
        query = filter;
        return {
            select() {
                return this;
            },
            lean: async () => null
        };
    };
    t.after(() => {
        CustomFlowerRequest.findOne = originalFindOne;
    });

    await assert.rejects(
        customFlowerRequestService.getMyRequestById({
            customerId: String(customerId),
            requestId: String(requestId)
        }),
        (error) => error.statusCode === 404
    );
    assert.equal(String(query.customer), String(customerId));
    assert.equal(String(query._id), String(requestId));
});

test("getAdminRequests filters status, searches request code and customer, and paginates", async (t) => {
    const originalUserFind = User.find;
    const originalRequestFind = CustomFlowerRequest.find;
    const originalCountDocuments = CustomFlowerRequest.countDocuments;
    let customerQuery;
    let requestQuery;
    let skip;
    let limit;
    User.find = (query) => {
        customerQuery = query;
        return {
            select() {
                return this;
            },
            lean: async () => [{ _id: customerId }]
        };
    };
    CustomFlowerRequest.find = (query) => {
        requestQuery = query;
        return {
            select() {
                return this;
            },
            populate() {
                return this;
            },
            sort() {
                return this;
            },
            skip(value) {
                skip = value;
                return this;
            },
            limit(value) {
                limit = value;
                return this;
            },
            lean: async () => []
        };
    };
    CustomFlowerRequest.countDocuments = async () => 0;
    t.after(() => {
        User.find = originalUserFind;
        CustomFlowerRequest.find = originalRequestFind;
        CustomFlowerRequest.countDocuments = originalCountDocuments;
    });

    const result = await customFlowerRequestService.getAdminRequests({
        search: "CFO.+",
        status: "PENDING",
        page: 2,
        limit: 5
    });

    assert.equal(customerQuery.role, "CUSTOMER");
    assert.equal(customerQuery.$or[0].fullName.source, "CFO\\.\\+");
    assert.equal(requestQuery.status, "PENDING");
    assert.equal(requestQuery.$or[0].requestCode.test("CFO.+"), true);
    assert.equal(requestQuery.$or[0].requestCode.test("CFOxxx"), false);
    assert.equal(String(requestQuery.$or[1].customer.$in[0]), String(customerId));
    assert.equal(skip, 5);
    assert.equal(limit, 5);
    assert.deepEqual(result.pagination, { page: 2, limit: 5, total: 0, totalPages: 0 });
});

test("updateRequestStatus enforces valid transitions and rejection reasons", async (t) => {
    const originalFindById = CustomFlowerRequest.findById;
    CustomFlowerRequest.findById = () => ({
        select() {
            return this;
        },
        lean: async () => ({ _id: requestId, status: "PENDING" })
    });

    t.after(() => {
        CustomFlowerRequest.findById = originalFindById;
    });

    await assert.rejects(
        customFlowerRequestService.updateRequestStatus({
            requestId: String(requestId),
            status: "REJECTED",
            rejectionReason: "  "
        }),
        (error) => error.statusCode === 400
    );
    await assert.rejects(
        customFlowerRequestService.updateRequestStatus({
            requestId: String(requestId),
            status: "COMPLETED"
        }),
        (error) => error.statusCode === 409
    );
});

test("updateRequestStatus atomically applies an allowed transition", async (t) => {
    const originalFindById = CustomFlowerRequest.findById;
    const originalFindOneAndUpdate = CustomFlowerRequest.findOneAndUpdate;
    let updateFilter;
    let updateOperation;
    CustomFlowerRequest.findById = () => ({
        select() {
            return this;
        },
        lean: async () => ({ _id: requestId, status: "PENDING" })
    });
    CustomFlowerRequest.findOneAndUpdate = (filter, update) => {
        updateFilter = filter;
        updateOperation = update;
        return {
            select() {
                return this;
            },
            populate() {
                return this;
            },
            lean: async () => ({
                _id: requestId,
                requestCode: "CFO-20261214-A1B2C3",
                items: [],
                status: "CONFIRMED"
            })
        };
    };
    t.after(() => {
        CustomFlowerRequest.findById = originalFindById;
        CustomFlowerRequest.findOneAndUpdate = originalFindOneAndUpdate;
    });

    const result = await customFlowerRequestService.updateRequestStatus({
        requestId: String(requestId),
        status: "CONFIRMED"
    });

    assert.deepEqual(updateFilter, { _id: String(requestId), status: "PENDING" });
    assert.deepEqual(updateOperation, { $set: { status: "CONFIRMED", rejectionReason: "" } });
    assert.equal(result.status, "CONFIRMED");
});

test("custom request progresses from preparation to shipping before completion", async (t) => {
    const originalFindById = CustomFlowerRequest.findById;
    const originalFindOneAndUpdate = CustomFlowerRequest.findOneAndUpdate;
    let currentStatus = "PREPARING";
    const transitionFilters = [];

    CustomFlowerRequest.findById = () => ({
        select() {
            return this;
        },
        lean: async () => ({ _id: requestId, status: currentStatus })
    });
    CustomFlowerRequest.findOneAndUpdate = (filter, update) => {
        transitionFilters.push(filter);
        return {
            select() {
                return this;
            },
            populate() {
                return this;
            },
            lean: async () => {
                currentStatus = update.$set.status;
                return {
                    _id: requestId,
                    requestCode: "CFO-20261214-A1B2C3",
                    items: [],
                    status: currentStatus
                };
            }
        };
    };
    t.after(() => {
        CustomFlowerRequest.findById = originalFindById;
        CustomFlowerRequest.findOneAndUpdate = originalFindOneAndUpdate;
    });

    const shipping = await customFlowerRequestService.updateRequestStatus({
        requestId: String(requestId),
        status: "SHIPPING"
    });
    const completed = await customFlowerRequestService.updateRequestStatus({
        requestId: String(requestId),
        status: "COMPLETED"
    });

    assert.equal(shipping.status, "SHIPPING");
    assert.equal(completed.status, "COMPLETED");
    assert.deepEqual(transitionFilters, [
        { _id: String(requestId), status: "PREPARING" },
        { _id: String(requestId), status: "SHIPPING" }
    ]);
});

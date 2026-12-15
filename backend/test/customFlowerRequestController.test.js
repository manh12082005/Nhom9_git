const test = require("node:test");
const assert = require("node:assert/strict");
const customFlowerRequestService = require("../services/customFlowerRequestService");
const { getAdminRequests } = require("../controllers/customFlowerRequestController");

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

test("admin request list treats an empty status as no status filter", async (t) => {
    const originalGetAdminRequests = customFlowerRequestService.getAdminRequests;
    let received;
    customFlowerRequestService.getAdminRequests = async (params) => {
        received = params;
        return { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
    };
    t.after(() => {
        customFlowerRequestService.getAdminRequests = originalGetAdminRequests;
    });

    const res = createMockRes();
    let nextError;
    await getAdminRequests({ query: { status: "", page: "1", limit: "10" } }, res, (error) => {
        nextError = error;
    });

    assert.equal(nextError, undefined);
    assert.equal(res.statusCode, 200);
    assert.equal(received.status, undefined);
    assert.deepEqual(received, { search: "", status: undefined, page: 1, limit: 10 });
});

test("admin request list still rejects an unknown non-empty status", async () => {
    const res = createMockRes();
    let nextCalled = false;
    await getAdminRequests({ query: { status: "UNKNOWN" } }, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

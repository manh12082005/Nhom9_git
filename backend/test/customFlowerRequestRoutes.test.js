const test = require("node:test");
const assert = require("node:assert/strict");
const customerRoutes = require("../routes/customFlowerRequestRoutes");
const adminRoutes = require("../routes/adminCustomFlowerRequestRoutes");
const { authenticate } = require("../middlewares/authMiddleware");
const authenticateMiddleware = require("../middleware/authenticateMiddleware");
const authorizeAdminMiddleware = require("../middleware/authorizeAdminMiddleware");

const createMockRes = () => {
    const res = {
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
    };
    return res;
};

test("Customer custom flower routes require cookie authentication and Customer role", () => {
    const [authLayer, roleLayer] = customerRoutes.stack;
    assert.equal(authLayer.handle, authenticate);

    const forbiddenRes = createMockRes();
    let nextCalled = false;
    roleLayer.handle({ user: { id: "u1", role: "ADMIN" } }, forbiddenRes, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(forbiddenRes.statusCode, 403);

    const okRes = createMockRes();
    roleLayer.handle({ user: { id: "u2", role: "CUSTOMER" } }, okRes, () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, true);
});

test("Admin custom flower routes require authentication and Admin role", () => {
    assert.deepEqual(
        adminRoutes.stack.slice(0, 2).map((layer) => layer.handle),
        [authenticateMiddleware, authorizeAdminMiddleware]
    );
});

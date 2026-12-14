const test = require("node:test");
const assert = require("node:assert/strict");

const {
    AccountServiceError,
    changeCustomerPassword,
    getCustomerProfile,
    updateCustomerProfile
} = require("../services/accountService");

const createFakeUserModel = (userDoc) => ({
    findById() {
        return {
            select() {
                return Promise.resolve(userDoc);
            }
        };
    }
});

const createMockUser = (overrides = {}) => ({
    _id: "cust-1",
    fullName: overrides.fullName ?? "Nguyen Van A",
    email: overrides.email ?? "customer@example.com",
    phone: overrides.phone ?? "0912345678",
    address: overrides.address ?? "123 Pho Hue, Ha Noi",
    role: overrides.role ?? "CUSTOMER",
    createdAt: overrides.createdAt ?? new Date("2026-12-01T00:00:00.000Z"),
    password: Object.hasOwn(overrides, "password") ? overrides.password : "hashed-old-pw",
    googleId: overrides.googleId,
    saveCalls: 0,
    async comparePassword(candidate) {
        return Boolean(this.password && candidate === "OldPassword123");
    },
    async save() {
        this.saveCalls += 1;
        return this;
    }
});

test("getCustomerProfile returns safe DTO without password or googleId", async () => {
    const user = createMockUser({ googleId: "google-secret-sub" });
    const profile = await getCustomerProfile("cust-1", {
        UserModel: createFakeUserModel(user)
    });

    assert.deepEqual(profile, {
        id: "cust-1",
        fullName: "Nguyen Van A",
        email: "customer@example.com",
        phone: "0912345678",
        address: "123 Pho Hue, Ha Noi",
        role: "CUSTOMER",
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        hasPassword: true,
        hasGoogleLinked: true
    });
    assert.equal(Object.hasOwn(profile, "password"), false);
    assert.equal(Object.hasOwn(profile, "googleId"), false);
});

test("updateCustomerProfile updates whitelisted fields and ignores email/role", async () => {
    const user = createMockUser();
    const updated = await updateCustomerProfile(
        "cust-1",
        {
            fullName: "  Tran Thi B  ",
            phone: " 0987654321 ",
            address: " 456 Le Loi, TP HCM ",
            role: "ADMIN",
            email: "hacker@example.com"
        },
        { UserModel: createFakeUserModel(user) }
    );

    assert.equal(updated.fullName, "Tran Thi B");
    assert.equal(updated.phone, "0987654321");
    assert.equal(updated.address, "456 Le Loi, TP HCM");
    assert.equal(user.role, "CUSTOMER");
    assert.equal(user.email, "customer@example.com");
    assert.equal(user.saveCalls, 1);
});

test("updateCustomerProfile allows clearing phone/address and rejects invalid input", async () => {
    const user = createMockUser();
    const cleared = await updateCustomerProfile(
        "cust-1",
        { fullName: "Nguyen Van A", phone: "   ", address: "" },
        { UserModel: createFakeUserModel(user) }
    );
    assert.equal(cleared.phone, "");
    assert.equal(cleared.address, "");

    await assert.rejects(
        () =>
            updateCustomerProfile(
                "cust-1",
                { fullName: "A", phone: "123", address: "abc" },
                { UserModel: createFakeUserModel(user) }
            ),
        (err) =>
            err instanceof AccountServiceError &&
            err.statusCode === 400 &&
            err.code === "VALIDATION_ERROR" &&
            Boolean(err.errors?.fullName) &&
            Boolean(err.errors?.phone) &&
            Boolean(err.errors?.address)
    );
});

test("changeCustomerPassword validates current password, byte length, reuse, and Google-only users", async () => {
    const googleUser = createMockUser({ password: undefined, googleId: "g-1" });
    await assert.rejects(
        () =>
            changeCustomerPassword(
                "cust-1",
                { currentPassword: "a", newPassword: "NewPassword123" },
                { UserModel: createFakeUserModel(googleUser) }
            ),
        (err) => err.statusCode === 400 && err.code === "PASSWORD_NOT_SET"
    );

    const user = createMockUser();
    await assert.rejects(
        () =>
            changeCustomerPassword(
                "cust-1",
                { currentPassword: "WrongPassword", newPassword: "NewPassword123" },
                { UserModel: createFakeUserModel(user) }
            ),
        (err) => err.statusCode === 401 && err.code === "INVALID_CREDENTIALS"
    );

    await assert.rejects(
        () =>
            changeCustomerPassword(
                "cust-1",
                { currentPassword: "OldPassword123", newPassword: "OldPassword123" },
                { UserModel: createFakeUserModel(user) }
            ),
        (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await assert.rejects(
        () =>
            changeCustomerPassword(
                "cust-1",
                { currentPassword: "OldPassword123", newPassword: "😀".repeat(20) },
                { UserModel: createFakeUserModel(user) }
            ),
        (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await changeCustomerPassword(
        "cust-1",
        { currentPassword: "OldPassword123", newPassword: "NewPassword123" },
        { UserModel: createFakeUserModel(user) }
    );
    assert.equal(user.password, "NewPassword123");
    assert.equal(user.saveCalls, 1);
});

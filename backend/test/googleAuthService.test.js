const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../models/User");
const {
    GoogleAuthError,
    authenticateWithGoogle,
    normalizeGoogleName,
    verifyGoogleIdToken
} = require("../services/googleAuthService");

const createMockUserDoc = (overrides = {}) => {
    const doc = {
        _id: overrides._id || "user-1",
        fullName: overrides.fullName ?? "Original Name",
        email: overrides.email ?? "customer@example.com",
        password: overrides.password,
        googleId: overrides.googleId,
        emailVerified: overrides.emailVerified ?? false,
        role: overrides.role ?? "CUSTOMER",
        status: overrides.status ?? "ACTIVE",
        saveCalls: 0,
        async comparePassword(candidate) {
            return Boolean(this.password && candidate === this.password);
        },
        async save() {
            this.saveCalls += 1;
            return this;
        }
    };
    return doc;
};

const createFakeUserModel = ({
    byGoogleId = null,
    byEmail = null,
    createImpl = null,
    onRaceRequery = null
} = {}) => {
    let createAttempts = 0;

    return {
        findOne(filter) {
            return {
                select() {
                    if (Object.hasOwn(filter, "googleId")) {
                        if (onRaceRequery && createAttempts > 0) {
                            return Promise.resolve(onRaceRequery.byGoogleId ?? null);
                        }
                        return Promise.resolve(byGoogleId);
                    }
                    if (Object.hasOwn(filter, "email")) {
                        if (onRaceRequery && createAttempts > 0) {
                            return Promise.resolve(onRaceRequery.byEmail ?? null);
                        }
                        return Promise.resolve(byEmail);
                    }
                    return Promise.resolve(null);
                }
            };
        },
        async create(data) {
            createAttempts += 1;
            if (createImpl) {
                return createImpl(data);
            }
            return createMockUserDoc({
                _id: "new-user-1",
                ...data
            });
        }
    };
};

const defaultConfig = () => ({ googleClientId: "test-google-client-id" });

test("normalizeGoogleName falls back to email local part, caps at 100 chars, and uses default when too short", () => {
    assert.equal(normalizeGoogleName("  Nguyen Van A ", "a@example.com"), "Nguyen Van A");
    assert.equal(normalizeGoogleName("", "hoa.tuoi@example.com"), "hoa.tuoi");
    assert.equal(normalizeGoogleName("", "a@example.com"), "Khách hàng");
    assert.equal(normalizeGoogleName("A".repeat(120), "a@example.com").length, 100);
});

test("verifyGoogleIdToken distinguishes invalid tokens (401) from Google JWKS/network failures (500)", async () => {
    await assert.rejects(
        () => verifyGoogleIdToken("bad-token", { googleClientId: "" }),
        (err) => err instanceof GoogleAuthError && err.statusCode === 500 && err.code === "INTERNAL_ERROR"
    );

    const invalidTokenClient = {
        async verifyIdToken() {
            throw new Error("Wrong number of segments in token");
        }
    };
    await assert.rejects(
        () =>
            verifyGoogleIdToken("bad-token", {
                googleClientId: "client-id",
                oauthClient: invalidTokenClient
            }),
        (err) => err instanceof GoogleAuthError && err.statusCode === 401 && err.code === "UNAUTHENTICATED"
    );

    const networkErrorClient = {
        async verifyIdToken() {
            const err = new Error("Failed to retrieve public key");
            err.code = "ETIMEDOUT";
            throw err;
        }
    };
    await assert.rejects(
        () =>
            verifyGoogleIdToken("valid-token", {
                googleClientId: "client-id",
                oauthClient: networkErrorClient
            }),
        (err) => err instanceof GoogleAuthError && err.statusCode === 500 && err.code === "INTERNAL_ERROR"
    );
});

test("authenticateWithGoogle rejects missing credential, missing email, and unverified email", async () => {
    await assert.rejects(
        () => authenticateWithGoogle({ credential: "   " }),
        (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "tok" },
                {
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({ sub: "g-1", email_verified: true })
                }
            ),
        (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "tok" },
                {
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "g-1",
                        email: "user@example.com",
                        email_verified: false
                    })
                }
            ),
        (err) => err.statusCode === 403 && err.code === "GOOGLE_EMAIL_NOT_VERIFIED"
    );
});

test("authenticateWithGoogle creates a new verified Customer without password", async () => {
    let createdPayload = null;
    const fakeModel = createFakeUserModel({
        createImpl: async (data) => {
            createdPayload = data;
            return createMockUserDoc({ _id: "cust-new", ...data });
        }
    });

    const result = await authenticateWithGoogle(
        { credential: "valid-token" },
        {
            UserModel: fakeModel,
            getConfig: defaultConfig,
            verifyIdTokenFn: async () => ({
                sub: "google-sub-123",
                email: "  NewUser@Example.com ",
                email_verified: true,
                name: ""
            })
        }
    );

    assert.equal(result.isNewUser, true);
    assert.equal(createdPayload.email, "newuser@example.com");
    assert.equal(createdPayload.fullName, "newuser");
    assert.equal(createdPayload.googleId, "google-sub-123");
    assert.equal(createdPayload.emailVerified, true);
    assert.equal(createdPayload.role, "CUSTOMER");
    assert.equal(Object.hasOwn(createdPayload, "password"), false);
});

test("authenticateWithGoogle logs in existing user by googleId without overwriting fullName", async () => {
    const existing = createMockUserDoc({
        _id: "cust-1",
        fullName: "Existing Customer Name",
        email: "old@example.com",
        googleId: "google-sub-123",
        emailVerified: true
    });
    const fakeModel = createFakeUserModel({ byGoogleId: existing });

    const result = await authenticateWithGoogle(
        { credential: "valid-token" },
        {
            UserModel: fakeModel,
            getConfig: defaultConfig,
            verifyIdTokenFn: async () => ({
                sub: "google-sub-123",
                email: "changed@example.com",
                email_verified: true,
                name: "New Google Name"
            })
        }
    );

    assert.equal(result.isNewUser, false);
    assert.equal(result.user.fullName, "Existing Customer Name");
});

test("authenticateWithGoogle requires password to link existing account and handles wrong/right password", async () => {
    const existing = createMockUserDoc({
        _id: "cust-2",
        fullName: "Password User",
        email: "user@example.com",
        password: "correct-password",
        emailVerified: false
    });
    const fakeModel = createFakeUserModel({ byEmail: existing });

    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token" },
                {
                    UserModel: fakeModel,
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "google-sub-999",
                        email: "user@example.com",
                        email_verified: true,
                        name: "Google Name"
                    })
                }
            ),
        (err) => err.statusCode === 409 && err.code === "ACCOUNT_LINK_REQUIRED"
    );
    assert.equal(existing.googleId, undefined);

    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token", password: "wrong-password" },
                {
                    UserModel: fakeModel,
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "google-sub-999",
                        email: "user@example.com",
                        email_verified: true
                    })
                }
            ),
        (err) => err.statusCode === 401 && err.code === "INVALID_CREDENTIALS"
    );
    assert.equal(existing.googleId, undefined);

    const linked = await authenticateWithGoogle(
        { credential: "valid-token", password: "correct-password" },
        {
            UserModel: fakeModel,
            getConfig: defaultConfig,
            verifyIdTokenFn: async () => ({
                sub: "google-sub-999",
                email: "user@example.com",
                email_verified: true,
                name: "Should Not Overwrite"
            })
        }
    );

    assert.equal(linked.isNewUser, false);
    assert.equal(existing.googleId, "google-sub-999");
    assert.equal(existing.emailVerified, true);
    assert.equal(existing.fullName, "Password User");
    assert.equal(existing.saveCalls, 1);
});

test("authenticateWithGoogle rejects ADMIN, INACTIVE, and ACCOUNT_CONFLICT", async () => {
    const adminUser = createMockUserDoc({ role: "ADMIN", password: "pw" });
    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token" },
                {
                    UserModel: createFakeUserModel({ byEmail: adminUser }),
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "sub-admin",
                        email: "admin@bloomify.com",
                        email_verified: true
                    })
                }
            ),
        (err) => err.statusCode === 403 && err.code === "FORBIDDEN"
    );

    const inactiveUser = createMockUserDoc({ status: "INACTIVE", googleId: "sub-inactive" });
    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token" },
                {
                    UserModel: createFakeUserModel({ byGoogleId: inactiveUser }),
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "sub-inactive",
                        email: "inactive@example.com",
                        email_verified: true
                    })
                }
            ),
        (err) => err.statusCode === 403 && err.code === "ACCOUNT_UNAVAILABLE"
    );

    const conflictUser = createMockUserDoc({ googleId: "other-google-sub" });
    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token" },
                {
                    UserModel: createFakeUserModel({ byEmail: conflictUser }),
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "sub-new",
                        email: "conflict@example.com",
                        email_verified: true
                    })
                }
            ),
        (err) => err.statusCode === 409 && err.code === "ACCOUNT_CONFLICT"
    );
});

test("authenticateWithGoogle handles concurrent E11000 races cleanly", async () => {
    const racedGoogleUser = createMockUserDoc({
        _id: "race-1",
        email: "race@example.com",
        googleId: "sub-race"
    });
    const raceGoogleModel = createFakeUserModel({
        createImpl: async () => {
            const err = new Error("duplicate key");
            err.code = 11000;
            throw err;
        },
        onRaceRequery: { byGoogleId: racedGoogleUser }
    });

    const res = await authenticateWithGoogle(
        { credential: "valid-token" },
        {
            UserModel: raceGoogleModel,
            getConfig: defaultConfig,
            verifyIdTokenFn: async () => ({
                sub: "sub-race",
                email: "race@example.com",
                email_verified: true
            })
        }
    );
    assert.equal(res.isNewUser, false);
    assert.equal(res.user._id, "race-1");

    const racedPasswordUser = createMockUserDoc({
        _id: "race-2",
        email: "race2@example.com",
        password: "secret"
    });
    const racePasswordModel = createFakeUserModel({
        createImpl: async () => {
            const err = new Error("duplicate key");
            err.code = 11000;
            throw err;
        },
        onRaceRequery: { byEmail: racedPasswordUser }
    });

    await assert.rejects(
        () =>
            authenticateWithGoogle(
                { credential: "valid-token" },
                {
                    UserModel: racePasswordModel,
                    getConfig: defaultConfig,
                    verifyIdTokenFn: async () => ({
                        sub: "sub-race-2",
                        email: "race2@example.com",
                        email_verified: true
                    })
                }
            ),
        (err) => err.statusCode === 409 && err.code === "ACCOUNT_LINK_REQUIRED"
    );
});

test("User.comparePassword returns false via timing-safe dummy hash when user has no password", async () => {
    const googleOnlyUser = new User({
        fullName: "Google User",
        email: "googleonly@example.com",
        googleId: "sub-google-only",
        emailVerified: true,
        role: "CUSTOMER"
    });

    assert.equal(googleOnlyUser.password, undefined);
    assert.equal(await googleOnlyUser.comparePassword("any-password"), false);
});

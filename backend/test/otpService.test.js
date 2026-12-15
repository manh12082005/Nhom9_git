const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const {
    OtpServiceError,
    sendRegisterOtp,
    verifyRegisterOtp,
    consumeRegisterVerificationToken,
    sendForgotPasswordOtp,
    verifyForgotPasswordOtp,
    resetPasswordWithOtp
} = require("../services/otpService");

function createFakeOtpCodeModel() {
    const records = [];
    let idSeq = 1;

    const wrapDoc = (raw) => {
        const doc = {
            ...raw,
            async save() {
                const idx = records.findIndex((item) => item._id === doc._id);
                if (idx >= 0) {
                    records[idx] = { ...doc };
                }
                return doc;
            }
        };
        return doc;
    };

    return {
        records,
        async create(data) {
            const now = data.createdAt || new Date();
            const row = {
                _id: `otp-${idSeq++}`,
                createdAt: now,
                updatedAt: now,
                consumedAt: null,
                invalidatedAt: null,
                actionTokenHash: null,
                actionTokenExpiresAt: null,
                actionTokenConsumedAt: null,
                ...data
            };
            records.push(row);
            return wrapDoc(row);
        },
        async deleteOne(query) {
            const idx = records.findIndex((item) => item._id === query._id);
            if (idx >= 0) {
                records.splice(idx, 1);
            }
        },
        async updateMany(filter, update) {
            const setFields = update.$set || {};
            for (const item of records) {
                const matches =
                    item.email === filter.email &&
                    item.purpose === filter.purpose &&
                    item.consumedAt === filter.consumedAt &&
                    item.invalidatedAt === filter.invalidatedAt;
                if (matches) {
                    Object.assign(item, setFields);
                }
            }
        },
        find(filter) {
            const minCreatedAt = filter.createdAt?.$gte
                ? new Date(filter.createdAt.$gte).getTime()
                : 0;
            let matched = records.filter(
                (item) =>
                    item.email === filter.email &&
                    item.purpose === filter.purpose &&
                    new Date(item.createdAt).getTime() >= minCreatedAt
            );
            return {
                sort(sortSpec) {
                    if (sortSpec.createdAt === -1) {
                        matched = [...matched].sort(
                            (a, b) =>
                                new Date(b.createdAt).getTime() -
                                new Date(a.createdAt).getTime()
                        );
                    }
                    return Promise.resolve(matched.map(wrapDoc));
                }
            };
        },
        findOne(filter) {
            let matched = records.filter(
                (item) =>
                    item.email === filter.email &&
                    item.purpose === filter.purpose &&
                    item.consumedAt === filter.consumedAt &&
                    item.invalidatedAt === filter.invalidatedAt
            );
            return {
                sort(sortSpec) {
                    if (sortSpec.createdAt === -1) {
                        matched = [...matched].sort(
                            (a, b) =>
                                new Date(b.createdAt).getTime() -
                                new Date(a.createdAt).getTime()
                        );
                    }
                    return this;
                },
                select() {
                    return Promise.resolve(matched[0] ? wrapDoc(matched[0]) : null);
                }
            };
        },
        async findOneAndUpdate(filter, update) {
            const minExpiresAt = filter.actionTokenExpiresAt?.$gt
                ? new Date(filter.actionTokenExpiresAt.$gt).getTime()
                : 0;
            const found = records.find(
                (item) =>
                    item.email === filter.email &&
                    item.purpose === filter.purpose &&
                    item.actionTokenHash === filter.actionTokenHash &&
                    item.actionTokenConsumedAt === filter.actionTokenConsumedAt &&
                    item.actionTokenExpiresAt &&
                    new Date(item.actionTokenExpiresAt).getTime() > minExpiresAt
            );
            if (!found) {
                return null;
            }
            Object.assign(found, update.$set || {});
            return wrapDoc(found);
        }
    };
}

function createFakeUserModel(users = []) {
    return {
        async findOne({ email }) {
            const found = users.find((u) => u.email === email) || null;
            if (!found) {
                return null;
            }
            return {
                ...found,
                saveCalls: 0,
                async save() {
                    this.saveCalls += 1;
                    Object.assign(found, {
                        password: this.password,
                        emailVerified: this.emailVerified
                    });
                    return this;
                }
            };
        }
    };
}

test("sendRegisterOtp rejects existing email with 409 EMAIL_EXISTS", async () => {
    const UserModel = createFakeUserModel([
        { _id: "u1", email: "taken@example.com", role: "CUSTOMER", status: "ACTIVE" }
    ]);
    const OtpCodeModel = createFakeOtpCodeModel();
    let emailSent = false;

    await assert.rejects(
        () =>
            sendRegisterOtp(
                { email: "  Taken@Example.com " },
                {
                    UserModel,
                    OtpCodeModel,
                    sendOtpEmailFn: async () => {
                        emailSent = true;
                    }
                }
            ),
        (err) => err instanceof OtpServiceError && err.statusCode === 409 && err.code === "EMAIL_EXISTS"
    );
    assert.equal(emailSent, false);
    assert.equal(OtpCodeModel.records.length, 0);
});

test("sendRegisterOtp stores hashed OTP, enforces cooldown & hourly limit, and rolls back on mail error", async () => {
    const UserModel = createFakeUserModel([]);
    const OtpCodeModel = createFakeOtpCodeModel();
    let nowMs = new Date("2026-12-15T10:00:00Z").getTime();
    const sentEmails = [];

    const result = await sendRegisterOtp(
        { email: "newuser@gmail.com" },
        {
            UserModel,
            OtpCodeModel,
            now: () => new Date(nowMs),
            generateOtpFn: () => "482910",
            sendOtpEmailFn: async (payload) => {
                sentEmails.push(payload);
            }
        }
    );

    assert.equal(result.email, "newuser@gmail.com");
    assert.equal(result.expiresInSeconds, 300);
    assert.equal(result.resendCooldownSeconds, 60);
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].code, "482910");
    assert.equal(OtpCodeModel.records.length, 1);
    assert.notEqual(OtpCodeModel.records[0].codeHash, "482910");

    // Within 60s cooldown -> 429
    nowMs += 20 * 1000;
    await assert.rejects(
        () =>
            sendRegisterOtp(
                { email: "newuser@gmail.com" },
                {
                    UserModel,
                    OtpCodeModel,
                    now: () => new Date(nowMs),
                    sendOtpEmailFn: async () => {}
                }
            ),
        (err) =>
            err.statusCode === 429 &&
            err.code === "OTP_RATE_LIMITED" &&
            err.extraData?.retryAfterSeconds === 40
    );

    // Mail delivery error rolls back newly created OTP record
    nowMs += 61 * 1000;
    await assert.rejects(
        () =>
            sendRegisterOtp(
                { email: "newuser@gmail.com" },
                {
                    UserModel,
                    OtpCodeModel,
                    now: () => new Date(nowMs),
                    sendOtpEmailFn: async () => {
                        throw new Error("SMTP down");
                    }
                }
            ),
        (err) => err.statusCode === 500 && err.code === "INTERNAL_ERROR"
    );
    assert.equal(OtpCodeModel.records.length, 1);
});

test("verifyRegisterOtp handles wrong attempts, max attempts, expiry, and single-use verificationToken", async () => {
    const UserModel = createFakeUserModel([]);
    const OtpCodeModel = createFakeOtpCodeModel();
    let nowMs = new Date("2026-12-15T10:00:00Z").getTime();

    await sendRegisterOtp(
        { email: "verify@gmail.com" },
        {
            UserModel,
            OtpCodeModel,
            now: () => new Date(nowMs),
            generateOtpFn: () => "123456",
            sendOtpEmailFn: async () => {}
        }
    );

    // Wrong OTP 4 times -> 400 OTP_INVALID, 5th time -> 429 OTP_MAX_ATTEMPTS
    for (let attempt = 1; attempt <= 4; attempt += 1) {
        await assert.rejects(
            () =>
                verifyRegisterOtp(
                    { email: "verify@gmail.com", otp: "000000" },
                    { OtpCodeModel, now: () => new Date(nowMs) }
                ),
            (err) =>
                err.statusCode === 400 &&
                err.code === "OTP_INVALID" &&
                err.extraData?.remainingAttempts === 5 - attempt
        );
    }

    await assert.rejects(
        () =>
            verifyRegisterOtp(
                { email: "verify@gmail.com", otp: "000000" },
                { OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 429 && err.code === "OTP_MAX_ATTEMPTS"
    );

    // Request a fresh code after cooldown
    nowMs += 65 * 1000;
    await sendRegisterOtp(
        { email: "verify@gmail.com" },
        {
            UserModel,
            OtpCodeModel,
            now: () => new Date(nowMs),
            generateOtpFn: () => "654321",
            sendOtpEmailFn: async () => {}
        }
    );

    const verified = await verifyRegisterOtp(
        { email: "verify@gmail.com", otp: "654321" },
        { OtpCodeModel, now: () => new Date(nowMs) }
    );
    assert.ok(verified.verificationToken);

    // Consume once succeeds
    await consumeRegisterVerificationToken(
        { email: "verify@gmail.com", verificationToken: verified.verificationToken },
        { OtpCodeModel, now: () => new Date(nowMs) }
    );

    // Second consume fails (single-use)
    await assert.rejects(
        () =>
            consumeRegisterVerificationToken(
                { email: "verify@gmail.com", verificationToken: verified.verificationToken },
                { OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 401 && err.code === "OTP_VERIFICATION_REQUIRED"
    );

    // Expired OTP rejected
    nowMs += 65 * 1000;
    await sendRegisterOtp(
        { email: "expired@gmail.com" },
        {
            UserModel,
            OtpCodeModel,
            now: () => new Date(nowMs),
            generateOtpFn: () => "111222",
            sendOtpEmailFn: async () => {}
        }
    );
    nowMs += 301 * 1000;
    await assert.rejects(
        () =>
            verifyRegisterOtp(
                { email: "expired@gmail.com", otp: "111222" },
                { OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 400 && err.code === "OTP_EXPIRED"
    );
});

test("sendForgotPasswordOtp uses anti-enumeration 200 for unknown, ADMIN, and INACTIVE users without emailing", async () => {
    const UserModel = createFakeUserModel([
        { _id: "a1", email: "admin@bloomify.com", role: "ADMIN", status: "ACTIVE" },
        { _id: "i1", email: "inactive@example.com", role: "CUSTOMER", status: "INACTIVE" }
    ]);
    const OtpCodeModel = createFakeOtpCodeModel();
    let sendCount = 0;

    for (const email of ["missing@example.com", "admin@bloomify.com", "inactive@example.com"]) {
        const res = await sendForgotPasswordOtp(
            { email },
            {
                UserModel,
                OtpCodeModel,
                sendOtpEmailFn: async () => {
                    sendCount += 1;
                }
            }
        );
        assert.equal(res.message, "Nếu email đã đăng ký, mã OTP đã được gửi.");
    }

    assert.equal(sendCount, 0);
    assert.equal(OtpCodeModel.records.length, 0);
});

test("forgot-password flow allows Google-only Customer to set password and prevents token reuse or purpose mismatch", async () => {
    const googleCustomer = {
        _id: "g1",
        email: "googleuser@gmail.com",
        role: "CUSTOMER",
        status: "ACTIVE",
        googleId: "sub-123",
        emailVerified: true,
        password: null
    };
    const UserModel = createFakeUserModel([googleCustomer]);
    const OtpCodeModel = createFakeOtpCodeModel();
    let nowMs = new Date("2026-12-15T12:00:00Z").getTime();
    let emailedCode = null;

    await sendForgotPasswordOtp(
        { email: "googleuser@gmail.com" },
        {
            UserModel,
            OtpCodeModel,
            now: () => new Date(nowMs),
            generateOtpFn: () => "778899",
            sendOtpEmailFn: async ({ code, purpose }) => {
                assert.equal(purpose, "RESET_PASSWORD");
                emailedCode = code;
            }
        }
    );
    assert.equal(emailedCode, "778899");

    const verified = await verifyForgotPasswordOtp(
        { email: "googleuser@gmail.com", otp: "778899" },
        { UserModel, OtpCodeModel, now: () => new Date(nowMs) }
    );
    assert.ok(verified.resetToken);

    // Cannot use RESET_PASSWORD token for REGISTER
    await assert.rejects(
        () =>
            consumeRegisterVerificationToken(
                { email: "googleuser@gmail.com", verificationToken: verified.resetToken },
                { OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 401 && err.code === "OTP_VERIFICATION_REQUIRED"
    );

    // Reject password > 72 UTF-8 bytes
    await assert.rejects(
        () =>
            resetPasswordWithOtp(
                {
                    email: "googleuser@gmail.com",
                    resetToken: verified.resetToken,
                    newPassword: "😀".repeat(19)
                },
                { UserModel, OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    // Valid reset updates password
    const resetRes = await resetPasswordWithOtp(
        {
            email: "googleuser@gmail.com",
            resetToken: verified.resetToken,
            newPassword: "NewSecurePassword123"
        },
        { UserModel, OtpCodeModel, now: () => new Date(nowMs) }
    );
    assert.equal(resetRes.message, "Đặt lại mật khẩu thành công. Vui lòng đăng nhập.");
    assert.equal(googleCustomer.password, "NewSecurePassword123");
    assert.equal(googleCustomer.emailVerified, true);

    // Reusing resetToken fails
    await assert.rejects(
        () =>
            resetPasswordWithOtp(
                {
                    email: "googleuser@gmail.com",
                    resetToken: verified.resetToken,
                    newPassword: "AnotherPassword123"
                },
                { UserModel, OtpCodeModel, now: () => new Date(nowMs) }
            ),
        (err) => err.statusCode === 401 && err.code === "INVALID_RESET_TOKEN"
    );

    // Ensure raw token is hashed in DB
    const storedHash = OtpCodeModel.records[0].actionTokenHash;
    assert.equal(
        storedHash,
        crypto.createHash("sha256").update(verified.resetToken).digest("hex")
    );
});

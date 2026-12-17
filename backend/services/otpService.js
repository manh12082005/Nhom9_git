const crypto = require("crypto");
const User = require("../models/User");
const OtpCode = require("../models/OtpCode");
const { sendOtpEmail } = require("./emailService");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_CODE_REGEX = /^\d{6}$/;

const OTP_TTL_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS_PER_OTP = 5;
const ACTION_TOKEN_TTL_SECONDS = 600;
const CLEANUP_TTL_SECONDS = 3600;

const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

class OtpServiceError extends Error {
    constructor(statusCode, code, message, extraData = null) {
        super(message);
        this.name = "OtpServiceError";
        this.statusCode = statusCode;
        this.code = code;
        this.extraData = extraData;
    }
}

const normalizeEmail = (email) =>
    typeof email === "string" ? email.trim().toLowerCase() : "";

const assertValidEmail = (email) => {
    const normalized = normalizeEmail(email);
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
        throw new OtpServiceError(
            400,
            "VALIDATION_ERROR",
            "Email không đúng định dạng",
            {
                errors: {
                    email: normalized ? "Email không đúng định dạng" : "Vui lòng nhập email"
                }
            }
        );
    }
    return normalized;
};

const validatePasswordValue = (password) => {
    if (typeof password !== "string" || password.length === 0) {
        return "Vui lòng nhập mật khẩu mới";
    }

    const charLength = Array.from(password).length;
    const byteLength = Buffer.byteLength(password, "utf8");
    if (
        charLength < MIN_PASSWORD_CHARS ||
        charLength > MAX_PASSWORD_CHARS ||
        byteLength > MAX_PASSWORD_BYTES
    ) {
        return "Mật khẩu phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8";
    }

    return null;
};

const generateNumericOtp = () =>
    String(crypto.randomInt(0, 1000000)).padStart(6, "0");

const hashOtpCode = (code, salt) =>
    crypto.createHash("sha256").update(`${salt}:${code}`).digest("hex");

const hashActionToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

const safeCompareHex = (hexA, hexB) => {
    if (typeof hexA !== "string" || typeof hexB !== "string") {
        return false;
    }
    const bufA = Buffer.from(hexA, "hex");
    const bufB = Buffer.from(hexB, "hex");
    if (bufA.length === 0 || bufA.length !== bufB.length) {
        return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
};

const enforceSendRateLimit = async ({ OtpCodeModel, email, purpose, now }) => {
    const oneHourAgo = new Date(now.getTime() - 3600 * 1000);
    const recentRecords = await OtpCodeModel.find({
        email,
        purpose,
        createdAt: { $gte: oneHourAgo }
    }).sort({ createdAt: -1 });

    if (recentRecords.length === 0) {
        return;
    }

    const latest = recentRecords[0];
    const elapsedMs = now.getTime() - new Date(latest.createdAt).getTime();
    const cooldownMs = RESEND_COOLDOWN_SECONDS * 1000;

    if (elapsedMs < cooldownMs) {
        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((cooldownMs - elapsedMs) / 1000)
        );
        throw new OtpServiceError(
            429,
            "OTP_RATE_LIMITED",
            `Vui lòng đợi ${retryAfterSeconds} giây trước khi gửi lại mã OTP.`,
            { retryAfterSeconds }
        );
    }

    if (recentRecords.length >= MAX_SENDS_PER_HOUR) {
        const oldestInWindow = recentRecords[recentRecords.length - 1];
        const oldestElapsedMs =
            now.getTime() - new Date(oldestInWindow.createdAt).getTime();
        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((3600 * 1000 - oldestElapsedMs) / 1000)
        );
        throw new OtpServiceError(
            429,
            "OTP_RATE_LIMITED",
            "Bạn đã yêu cầu gửi mã OTP quá nhiều lần trong 1 giờ. Vui lòng thử lại sau.",
            { retryAfterSeconds }
        );
    }
};

const createAndSendOtp = async ({ email, purpose, deps = {} }) => {
    const OtpCodeModel = deps.OtpCodeModel || OtpCode;
    const sendEmailFn = deps.sendOtpEmailFn || sendOtpEmail;
    const now = deps.now ? deps.now() : new Date();
    const requestId = deps.requestId || "unknown";

    await OtpCodeModel.updateMany(
        {
            email,
            purpose,
            consumedAt: null,
            invalidatedAt: null
        },
        {
            $set: { invalidatedAt: now }
        }
    );

    const code = deps.generateOtpFn ? deps.generateOtpFn() : generateNumericOtp();
    const codeSalt = crypto.randomBytes(16).toString("hex");
    const codeHash = hashOtpCode(code, codeSalt);

    console.info("OTP database record creation started", { requestId });
    const otpDoc = await OtpCodeModel.create({
        email,
        purpose,
        codeHash,
        codeSalt,
        attempts: 0,
        maxAttempts: MAX_ATTEMPTS_PER_OTP,
        expiresAt: new Date(now.getTime() + OTP_TTL_SECONDS * 1000),
        cleanupAt: new Date(now.getTime() + CLEANUP_TTL_SECONDS * 1000),
        createdAt: now
    });
    console.info("OTP database record creation completed", { requestId });

    console.info("OTP email provider send started", { requestId, purpose });
    try {
        await sendEmailFn({
            to: email,
            code,
            purpose,
            expiresInMinutes: OTP_TTL_SECONDS / 60
        });
        console.info("OTP email provider send completed", { requestId, purpose });
    } catch (_error) {
        console.error("OTP email provider send failed", { requestId, purpose });
        await OtpCodeModel.deleteOne({ _id: otpDoc._id });
        throw new OtpServiceError(
            500,
            "INTERNAL_ERROR",
            "Không thể gửi email xác thực lúc này. Vui lòng thử lại sau."
        );
    }
};

const verifyOtpAndIssueToken = async ({ email, otp, purpose, deps = {} }) => {
    const normalizedOtp = typeof otp === "string" ? otp.trim() : "";
    if (!OTP_CODE_REGEX.test(normalizedOtp)) {
        throw new OtpServiceError(
            400,
            "VALIDATION_ERROR",
            "Mã OTP phải gồm đúng 6 chữ số.",
            {
                errors: {
                    otp: "Mã OTP phải gồm đúng 6 chữ số."
                }
            }
        );
    }

    const OtpCodeModel = deps.OtpCodeModel || OtpCode;
    const now = deps.now ? deps.now() : new Date();

    const otpDoc = await OtpCodeModel.findOne({
        email,
        purpose,
        consumedAt: null,
        invalidatedAt: null
    })
        .sort({ createdAt: -1 })
        .select("+codeHash +codeSalt");

    if (!otpDoc || new Date(otpDoc.expiresAt).getTime() <= now.getTime()) {
        throw new OtpServiceError(
            400,
            "OTP_EXPIRED",
            "Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng yêu cầu mã mới."
        );
    }

    if (otpDoc.attempts >= otpDoc.maxAttempts) {
        otpDoc.invalidatedAt = now;
        await otpDoc.save();
        throw new OtpServiceError(
            429,
            "OTP_MAX_ATTEMPTS",
            "Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã mới."
        );
    }

    const candidateHash = hashOtpCode(normalizedOtp, otpDoc.codeSalt);
    if (!safeCompareHex(candidateHash, otpDoc.codeHash)) {
        otpDoc.attempts += 1;
        if (otpDoc.attempts >= otpDoc.maxAttempts) {
            otpDoc.invalidatedAt = now;
            await otpDoc.save();
            throw new OtpServiceError(
                429,
                "OTP_MAX_ATTEMPTS",
                "Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã mới."
            );
        }

        await otpDoc.save();
        const remainingAttempts = otpDoc.maxAttempts - otpDoc.attempts;
        throw new OtpServiceError(
            400,
            "OTP_INVALID",
            `Mã OTP không đúng. Bạn còn ${remainingAttempts} lần thử.`,
            { remainingAttempts }
        );
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    otpDoc.consumedAt = now;
    otpDoc.actionTokenHash = hashActionToken(rawToken);
    otpDoc.actionTokenExpiresAt = new Date(
        now.getTime() + ACTION_TOKEN_TTL_SECONDS * 1000
    );
    await otpDoc.save();

    return {
        email,
        token: rawToken,
        expiresInSeconds: ACTION_TOKEN_TTL_SECONDS
    };
};

const consumeActionToken = async ({ email, token, purpose, deps = {} }) => {
    const normalizedEmail = assertValidEmail(email);
    const rawToken = typeof token === "string" ? token.trim() : "";
    const isReset = purpose === "RESET_PASSWORD";
    const errorCode = isReset
        ? "INVALID_RESET_TOKEN"
        : "OTP_VERIFICATION_REQUIRED";
    const errorMessage = isReset
        ? "Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng xác minh lại OTP."
        : "Phiên xác minh email không hợp lệ hoặc đã hết hạn. Vui lòng xác minh lại OTP.";

    if (!rawToken) {
        throw new OtpServiceError(401, errorCode, errorMessage);
    }

    const OtpCodeModel = deps.OtpCodeModel || OtpCode;
    const now = deps.now ? deps.now() : new Date();
    const tokenHash = hashActionToken(rawToken);

    const consumed = await OtpCodeModel.findOneAndUpdate(
        {
            email: normalizedEmail,
            purpose,
            actionTokenHash: tokenHash,
            actionTokenConsumedAt: null,
            actionTokenExpiresAt: { $gt: now }
        },
        {
            $set: { actionTokenConsumedAt: now }
        },
        { new: true }
    );

    if (!consumed) {
        throw new OtpServiceError(401, errorCode, errorMessage);
    }

    return consumed;
};

const sendRegisterOtp = async ({ email } = {}, deps = {}) => {
    const requestId = deps.requestId || "unknown";
    console.info("OTP email validation started", { requestId });
    const normalizedEmail = assertValidEmail(email);
    const UserModel = deps.UserModel || User;
    const OtpCodeModel = deps.OtpCodeModel || OtpCode;
    const now = deps.now ? deps.now() : new Date();

    console.info("OTP database email lookup started", { requestId });
    const existingUser = await UserModel.findOne({ email: normalizedEmail });
    console.info("OTP database email lookup completed", { requestId });
    if (existingUser) {
        throw new OtpServiceError(
            409,
            "EMAIL_EXISTS",
            "Email đã được sử dụng",
            {
                errors: {
                    email: "Email đã được sử dụng"
                }
            }
        );
    }

    console.info("OTP database rate-limit check started", { requestId });
    await enforceSendRateLimit({
        OtpCodeModel,
        email: normalizedEmail,
        purpose: "REGISTER",
        now
    });
    console.info("OTP database rate-limit check completed", { requestId });

    await createAndSendOtp({
        email: normalizedEmail,
        purpose: "REGISTER",
        deps
    });

    return {
        message: "Mã OTP đã được gửi đến email của bạn.",
        email: normalizedEmail,
        expiresInSeconds: OTP_TTL_SECONDS,
        resendCooldownSeconds: RESEND_COOLDOWN_SECONDS
    };
};

const verifyRegisterOtp = async ({ email, otp } = {}, deps = {}) => {
    const normalizedEmail = assertValidEmail(email);
    const verified = await verifyOtpAndIssueToken({
        email: normalizedEmail,
        otp,
        purpose: "REGISTER",
        deps
    });

    return {
        message: "Xác minh email thành công.",
        email: verified.email,
        verificationToken: verified.token,
        expiresInSeconds: verified.expiresInSeconds
    };
};

const consumeRegisterVerificationToken = async (
    { email, verificationToken } = {},
    deps = {}
) =>
    consumeActionToken({
        email,
        token: verificationToken,
        purpose: "REGISTER",
        deps
    });

const sendForgotPasswordOtp = async ({ email } = {}, deps = {}) => {
    const normalizedEmail = assertValidEmail(email);
    const UserModel = deps.UserModel || User;
    const OtpCodeModel = deps.OtpCodeModel || OtpCode;
    const now = deps.now ? deps.now() : new Date();

    await enforceSendRateLimit({
        OtpCodeModel,
        email: normalizedEmail,
        purpose: "RESET_PASSWORD",
        now
    });

    const user = await UserModel.findOne({ email: normalizedEmail });
    const isEligibleCustomer =
        user && user.role === "CUSTOMER" && user.status === "ACTIVE";

    if (isEligibleCustomer) {
        await createAndSendOtp({
            email: normalizedEmail,
            purpose: "RESET_PASSWORD",
            deps
        });
    }

    return {
        message: "Nếu email đã đăng ký, mã OTP đã được gửi.",
        expiresInSeconds: OTP_TTL_SECONDS,
        resendCooldownSeconds: RESEND_COOLDOWN_SECONDS
    };
};

const verifyForgotPasswordOtp = async ({ email, otp } = {}, deps = {}) => {
    const normalizedEmail = assertValidEmail(email);
    const UserModel = deps.UserModel || User;

    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user || user.role !== "CUSTOMER" || user.status !== "ACTIVE") {
        throw new OtpServiceError(
            400,
            "OTP_INVALID",
            "Mã OTP không đúng hoặc không thể sử dụng cho tài khoản này."
        );
    }

    const verified = await verifyOtpAndIssueToken({
        email: normalizedEmail,
        otp,
        purpose: "RESET_PASSWORD",
        deps
    });

    return {
        message: "Xác minh mã OTP thành công.",
        email: verified.email,
        resetToken: verified.token,
        expiresInSeconds: verified.expiresInSeconds
    };
};

const resetPasswordWithOtp = async (
    { email, resetToken, newPassword } = {},
    deps = {}
) => {
    const normalizedEmail = assertValidEmail(email);
    const passwordError = validatePasswordValue(newPassword);
    if (passwordError) {
        throw new OtpServiceError(
            400,
            "VALIDATION_ERROR",
            passwordError,
            {
                errors: {
                    newPassword: passwordError
                }
            }
        );
    }

    const UserModel = deps.UserModel || User;
    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user || user.role !== "CUSTOMER" || user.status !== "ACTIVE") {
        throw new OtpServiceError(
            401,
            "INVALID_RESET_TOKEN",
            "Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng xác minh lại OTP."
        );
    }

    await consumeActionToken({
        email: normalizedEmail,
        token: resetToken,
        purpose: "RESET_PASSWORD",
        deps
    });

    user.password = newPassword;
    user.emailVerified = true;
    await user.save();

    return {
        message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập."
    };
};

module.exports = {
    OtpServiceError,
    OTP_TTL_SECONDS,
    RESEND_COOLDOWN_SECONDS,
    MAX_SENDS_PER_HOUR,
    MAX_ATTEMPTS_PER_OTP,
    ACTION_TOKEN_TTL_SECONDS,
    sendRegisterOtp,
    verifyRegisterOtp,
    consumeRegisterVerificationToken,
    sendForgotPasswordOtp,
    verifyForgotPasswordOtp,
    resetPasswordWithOtp
};

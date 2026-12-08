const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const { getAuthConfig } = require("../config/env");

const ALLOWED_ISSUERS = new Set([
    "accounts.google.com",
    "https://accounts.google.com"
]);
const NETWORK_ERROR_CODES = new Set([
    "ECONNRESET",
    "ENOTFOUND",
    "ETIMEDOUT",
    "ECONNREFUSED",
    "EAI_AGAIN",
    "FETCH_ERROR"
]);
const NETWORK_ERROR_PATTERN =
    /network|timeout|fetch|socket|certificate|ENOTFOUND|ECONNREFUSED|Failed to retrieve|public key|certs/i;

class GoogleAuthError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "GoogleAuthError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const normalizeGoogleName = (name, email) => {
    const rawName = typeof name === "string" ? name.trim() : "";
    const emailLocalPart =
        typeof email === "string" ? email.split("@")[0].trim() : "";
    const candidate = rawName || emailLocalPart;
    const truncated = Array.from(candidate).slice(0, 100).join("").trim();

    if (Array.from(truncated).length < 2) {
        return "Khách hàng";
    }

    return truncated;
};

const isGoogleInfrastructureError = (error) => {
    if (!error) {
        return false;
    }

    if (NETWORK_ERROR_CODES.has(error.code)) {
        return true;
    }

    if (typeof error.status === "number" && error.status >= 500) {
        return true;
    }

    return NETWORK_ERROR_PATTERN.test(String(error.message || ""));
};

const verifyGoogleIdToken = async (
    credential,
    { googleClientId, oauthClient } = {}
) => {
    if (!googleClientId) {
        console.error("Google auth configuration error: GOOGLE_CLIENT_ID is missing.");
        throw new GoogleAuthError(
            500,
            "INTERNAL_ERROR",
            "Đã xảy ra lỗi. Vui lòng thử lại sau."
        );
    }

    const client = oauthClient || new OAuth2Client(googleClientId);
    let ticket;
    try {
        ticket = await client.verifyIdToken({
            idToken: credential,
            audience: googleClientId
        });
    } catch (error) {
        if (isGoogleInfrastructureError(error)) {
            console.error(
                "Google JWKS/network verification failed:",
                error ? error.message : "Unknown error"
            );
            throw new GoogleAuthError(
                500,
                "INTERNAL_ERROR",
                "Đã xảy ra lỗi. Vui lòng thử lại sau."
            );
        }

        console.warn(
            "Google ID token rejected:",
            error ? error.message : "Invalid token"
        );
        throw new GoogleAuthError(
            401,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
        );
    }

    const payload = ticket && typeof ticket.getPayload === "function"
        ? ticket.getPayload()
        : null;

    if (
        !payload ||
        typeof payload.sub !== "string" ||
        !payload.sub.trim() ||
        !ALLOWED_ISSUERS.has(payload.iss)
    ) {
        throw new GoogleAuthError(
            401,
            "UNAUTHENTICATED",
            "Vui lòng đăng nhập để tiếp tục."
        );
    }

    return payload;
};

const assertCustomerEligible = (user) => {
    if (user.role === "ADMIN") {
        throw new GoogleAuthError(
            403,
            "FORBIDDEN",
            "Tài khoản này không đăng nhập bằng Google được. Vui lòng dùng email và mật khẩu."
        );
    }

    if (user.status === "INACTIVE" || user.role !== "CUSTOMER") {
        throw new GoogleAuthError(
            403,
            "ACCOUNT_UNAVAILABLE",
            "Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ."
        );
    }
};

const resolveExistingUser = async (
    { byGoogleId, byEmail },
    { googleId, password }
) => {
    if (byGoogleId) {
        assertCustomerEligible(byGoogleId);
        return { user: byGoogleId, isNewUser: false };
    }

    assertCustomerEligible(byEmail);

    if (byEmail.googleId && byEmail.googleId !== googleId) {
        throw new GoogleAuthError(
            409,
            "ACCOUNT_CONFLICT",
            "Email này đã được liên kết với một tài khoản Google khác."
        );
    }

    if (byEmail.googleId === googleId) {
        return { user: byEmail, isNewUser: false };
    }

    if (typeof password !== "string" || password.length === 0) {
        throw new GoogleAuthError(
            409,
            "ACCOUNT_LINK_REQUIRED",
            "Email này đã có tài khoản. Vui lòng nhập mật khẩu hiện tại để liên kết với Google."
        );
    }

    const isPasswordValid = await byEmail.comparePassword(password);
    if (!isPasswordValid) {
        throw new GoogleAuthError(
            401,
            "INVALID_CREDENTIALS",
            "Mật khẩu không đúng. Vui lòng thử lại."
        );
    }

    byEmail.googleId = googleId;
    byEmail.emailVerified = true;
    await byEmail.save();

    return { user: byEmail, isNewUser: false };
};

const authenticateWithGoogle = async (
    { credential, password } = {},
    deps = {}
) => {
    if (typeof credential !== "string" || credential.trim().length === 0) {
        throw new GoogleAuthError(
            400,
            "VALIDATION_ERROR",
            "Dữ liệu đăng nhập Google không hợp lệ."
        );
    }

    const UserModel = deps.UserModel || User;
    const config = deps.getConfig ? deps.getConfig() : getAuthConfig();
    const verifyFn = deps.verifyIdTokenFn || verifyGoogleIdToken;

    const payload = await verifyFn(credential.trim(), {
        googleClientId: config.googleClientId,
        oauthClient: deps.oauthClient
    });

    const rawEmail = typeof payload.email === "string" ? payload.email.trim() : "";
    if (!rawEmail) {
        throw new GoogleAuthError(
            400,
            "VALIDATION_ERROR",
            "Dữ liệu đăng nhập Google không hợp lệ."
        );
    }

    if (payload.email_verified !== true) {
        throw new GoogleAuthError(
            403,
            "GOOGLE_EMAIL_NOT_VERIFIED",
            "Email Google chưa được xác minh."
        );
    }

    const normalizedEmail = rawEmail.toLowerCase();
    const googleId = payload.sub.trim();

    const byGoogleId = await UserModel.findOne({ googleId }).select("+googleId");
    if (byGoogleId) {
        return resolveExistingUser({ byGoogleId }, { googleId, password });
    }

    const byEmail = await UserModel.findOne({ email: normalizedEmail }).select(
        "+googleId"
    );
    if (byEmail) {
        return resolveExistingUser({ byEmail }, { googleId, password });
    }

    try {
        const newUser = await UserModel.create({
            fullName: normalizeGoogleName(payload.name, normalizedEmail),
            email: normalizedEmail,
            googleId,
            emailVerified: true,
            role: "CUSTOMER"
        });

        return { user: newUser, isNewUser: true };
    } catch (error) {
        if (error && error.code === 11000) {
            const raceByGoogleId = await UserModel.findOne({ googleId }).select(
                "+googleId"
            );
            if (raceByGoogleId) {
                return resolveExistingUser(
                    { byGoogleId: raceByGoogleId },
                    { googleId, password }
                );
            }

            const raceByEmail = await UserModel.findOne({
                email: normalizedEmail
            }).select("+googleId");
            if (raceByEmail) {
                return resolveExistingUser(
                    { byEmail: raceByEmail },
                    { googleId, password }
                );
            }
        }

        throw error;
    }
};

module.exports = {
    GoogleAuthError,
    normalizeGoogleName,
    verifyGoogleIdToken,
    authenticateWithGoogle
};

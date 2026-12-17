const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { getAuthConfig } = require("../config/env");
const {
    AUTH_COOKIE_NAME,
    ALLOWED_ROLES,
    ERROR_MESSAGES,
    sendErrorResponse
} = require("../middlewares/authMiddleware");
const {
    GoogleAuthError,
    authenticateWithGoogle
} = require("../services/googleAuthService");
const {
    OtpServiceError,
    sendRegisterOtp,
    verifyRegisterOtp,
    consumeRegisterVerificationToken,
    sendForgotPasswordOtp,
    verifyForgotPasswordOtp,
    resetPasswordWithOtp
} = require("../services/otpService");

const loginV1 = async (req, res) => {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password) {
        return sendError(res, 400, "Vui lòng nhập email và mật khẩu.", "VALIDATION_ERROR");
    }
    if (!process.env.JWT_SECRET) {
        return sendError(res, 500, "Máy chủ chưa cấu hình phiên đăng nhập.", "AUTH_CONFIG_ERROR");
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
        return sendError(res, 401, "Email hoặc mật khẩu không chính xác.", "INVALID_CREDENTIALS");
    }
    if (user.status === "INACTIVE") {
        return sendError(res, 403, "Tài khoản đã bị vô hiệu hóa.", "ACCOUNT_INACTIVE");
    }

    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN || "8h"
    });
    return sendSuccess(res, 200, {
        token,
        user: { id: user._id.toString(), fullName: user.fullName, email: user.email, role: user.role }
    });
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PHONE_CHARS = 8;
const MAX_PHONE_CHARS = 30;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

const GENERIC_LOGIN_ERROR = "Email hoặc mật khẩu không đúng";

const DURATION_MULTIPLIERS_MS = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
};

const parseDurationToMs = (duration, fallbackMs) => {
    if (typeof duration === "number" && Number.isFinite(duration) && duration > 0) {
        return duration * 1000;
    }

    if (typeof duration !== "string") {
        return fallbackMs;
    }

    const match = duration.trim().match(/^(\d+)([smhd])$/i);
    if (!match) {
        return fallbackMs;
    }

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    return amount * DURATION_MULTIPLIERS_MS[unit];
};

const getCookieOptions = (isProduction) => ({
    httpOnly: true,
    // The Vercel frontend and Render API use different sites by default.
    // Cross-site session requests require SameSite=None and Secure.
    sameSite: isProduction ? "none" : "lax",
    secure: isProduction,
    path: "/"
});

const formatUserResponse = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role
});

const issueSessionCookie = (res, user) => {
    const {
        jwtSecret,
        customerTokenExpiresIn,
        adminTokenExpiresIn,
        isProduction
    } = getAuthConfig();

    const isAdmin = user.role === "ADMIN";
    const expiresIn = isAdmin ? adminTokenExpiresIn : customerTokenExpiresIn;
    const fallbackMs = isAdmin ? 8 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const maxAge = parseDurationToMs(expiresIn, fallbackMs);

    const token = jwt.sign(
        {
            sub: String(user._id),
            role: user.role
        },
        jwtSecret,
        {
            algorithm: "HS256",
            expiresIn
        }
    );

    res.cookie(AUTH_COOKIE_NAME, token, {
        ...getCookieOptions(isProduction),
        maxAge
    });
};

const validateRegisterInput = ({ fullName, email, phone, password }) => {
    const errors = {};

    const trimmedFullName = typeof fullName === "string" ? fullName.trim() : "";
    if (!trimmedFullName) {
        errors.fullName = "Vui lòng nhập họ tên";
    }

    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!normalizedEmail) {
        errors.email = "Vui lòng nhập email";
    } else if (!EMAIL_REGEX.test(normalizedEmail)) {
        errors.email = "Email không đúng định dạng";
    }

    let normalizedPhone = "";
    if (phone !== undefined && phone !== null) {
        if (typeof phone !== "string") {
            errors.phone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
        } else {
            normalizedPhone = phone.trim();
            const phoneCharLength = Array.from(normalizedPhone).length;
            if (
                phoneCharLength > 0 &&
                (phoneCharLength < MIN_PHONE_CHARS || phoneCharLength > MAX_PHONE_CHARS)
            ) {
                errors.phone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
            }
        }
    }

    if (typeof password !== "string" || password.length === 0) {
        errors.password = "Vui lòng nhập mật khẩu";
    } else {
        const charLength = Array.from(password).length;
        const byteLength = Buffer.byteLength(password, "utf8");

        if (
            charLength < MIN_PASSWORD_CHARS ||
            charLength > MAX_PASSWORD_CHARS ||
            byteLength > MAX_PASSWORD_BYTES
        ) {
            errors.password =
                "Mật khẩu phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8";
        }
    }

    return {
        errors,
        normalizedData: {
            fullName: trimmedFullName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password
        }
    };
};

const validateLoginInput = ({ email, password }) => {
    const errors = {};

    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!normalizedEmail) {
        errors.email = "Vui lòng nhập email";
    } else if (!EMAIL_REGEX.test(normalizedEmail)) {
        errors.email = "Email không đúng định dạng";
    }

    if (typeof password !== "string" || password.length === 0) {
        errors.password = "Vui lòng nhập mật khẩu";
    }

    return {
        errors,
        normalizedData: {
            email: normalizedEmail,
            password
        }
    };
};

const register = async (req, res) => {
    try {
        const { errors, normalizedData } = validateRegisterInput(req.body || {});

        if (Object.keys(errors).length > 0) {
            return sendErrorResponse(
                res,
                400,
                "VALIDATION_ERROR",
                "Dữ liệu đăng ký không hợp lệ",
                { errors }
            );
        }

        const existingUser = await User.findOne({ email: normalizedData.email });
        if (existingUser) {
            return sendErrorResponse(
                res,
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

        await consumeRegisterVerificationToken({
            email: normalizedData.email,
            verificationToken: req.body?.verificationToken
        });

        const newUser = await User.create({
            fullName: normalizedData.fullName,
            email: normalizedData.email,
            phone: normalizedData.phone,
            password: normalizedData.password,
            emailVerified: true,
            role: "CUSTOMER"
        });

        return res.status(201).json({
            message: "Đăng ký thành công, vui lòng đăng nhập",
            user: formatUserResponse(newUser)
        });
    } catch (error) {
        if (error instanceof OtpServiceError) {
            return sendErrorResponse(
                res,
                error.statusCode,
                error.code,
                error.message,
                error.extraData || undefined
            );
        }
        if (error && error.code === 11000) {
            return sendErrorResponse(
                res,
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

        if (error && error.name === "ValidationError") {
            return sendErrorResponse(
                res,
                400,
                "VALIDATION_ERROR",
                "Dữ liệu đăng ký không hợp lệ"
            );
        }

        console.error("Register error:", error ? error.message : "Unknown error");
        return sendErrorResponse(
            res,
            500,
            "INTERNAL_ERROR",
            ERROR_MESSAGES.INTERNAL_ERROR
        );
    }
};

const login = async (req, res) => {
    try {
        const { errors, normalizedData } = validateLoginInput(req.body || {});

        if (Object.keys(errors).length > 0) {
            return sendErrorResponse(
                res,
                400,
                "VALIDATION_ERROR",
                "Dữ liệu đăng nhập không hợp lệ",
                { errors }
            );
        }

        const user = await User.findOne({ email: normalizedData.email });
        if (!user) {
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                GENERIC_LOGIN_ERROR
            );
        }

        const isPasswordValid = await user.comparePassword(normalizedData.password);
        if (!isPasswordValid) {
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                GENERIC_LOGIN_ERROR
            );
        }

        if (user.status === "INACTIVE" || !ALLOWED_ROLES.has(user.role)) {
            console.warn(
                `Blocked login for user ${String(user._id)} due to ${
                    user.status === "INACTIVE" ? "inactive status" : "unsupported role"
                }.`
            );
            return sendErrorResponse(
                res,
                403,
                "ACCOUNT_UNAVAILABLE",
                ERROR_MESSAGES.ACCOUNT_UNAVAILABLE
            );
        }

        issueSessionCookie(res, user);

        return res.status(200).json({
            message: "Đăng nhập thành công",
            user: formatUserResponse(user)
        });
    } catch (error) {
        console.error("Login error:", error ? error.message : "Unknown error");
        return sendErrorResponse(
            res,
            500,
            "INTERNAL_ERROR",
            ERROR_MESSAGES.INTERNAL_ERROR
        );
    }
};

const loginWithGoogle = async (req, res) => {
    try {
        const { credential, mode } = req.body || {};
        const { user, isNewUser } = await authenticateWithGoogle({
            credential,
            mode
        });

        issueSessionCookie(res, user);

        return res.status(isNewUser ? 201 : 200).json({
            message: "Đăng nhập thành công",
            user: formatUserResponse(user)
        });
    } catch (error) {
        if (error instanceof GoogleAuthError) {
            return sendErrorResponse(
                res,
                error.statusCode,
                error.code,
                error.message,
                error.extraData || undefined
            );
        }

        console.error(
            "Google login error:",
            error ? error.message : "Unknown error"
        );
        return sendErrorResponse(
            res,
            500,
            "INTERNAL_ERROR",
            ERROR_MESSAGES.INTERNAL_ERROR
        );
    }
};

const getCurrentSession = (req, res) =>
    res.status(200).json({
        user: req.user
    });

const logout = (req, res) => {
    const { isProduction } = getAuthConfig();
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions(isProduction));

    return res.status(200).json({
        message: "Đăng xuất thành công"
    });
};

const handleOtpRequest = async (res, actionFn, requestId = "unknown") => {
    try {
        const result = await actionFn();
        return res.status(200).json(result);
    } catch (error) {
        if (error instanceof OtpServiceError) {
            console.warn("OTP request rejected", {
                requestId,
                code: error.code,
                statusCode: error.statusCode
            });
            return sendErrorResponse(
                res,
                error.statusCode,
                error.code,
                error.message,
                error.extraData || undefined
            );
        }

        console.error(
            "OTP auth error:",
            { requestId, message: error ? error.message : "Unknown error" }
        );
        return sendErrorResponse(
            res,
            500,
            "INTERNAL_ERROR",
            ERROR_MESSAGES.INTERNAL_ERROR
        );
    }
};

const sendRegisterOtpHandler = (req, res) =>
    handleOtpRequest(
        res,
        () =>
            sendRegisterOtp(
                { email: req.body?.email },
                { requestId: req.requestId }
            ),
        req.requestId
    );

const verifyRegisterOtpHandler = (req, res) =>
    handleOtpRequest(res, () =>
        verifyRegisterOtp({
            email: req.body?.email,
            otp: req.body?.otp
        })
    );

const sendForgotPasswordOtpHandler = (req, res) =>
    handleOtpRequest(res, () =>
        sendForgotPasswordOtp({ email: req.body?.email })
    );

const verifyForgotPasswordOtpHandler = (req, res) =>
    handleOtpRequest(res, () =>
        verifyForgotPasswordOtp({
            email: req.body?.email,
            otp: req.body?.otp
        })
    );

const resetPasswordHandler = (req, res) =>
    handleOtpRequest(res, () =>
        resetPasswordWithOtp({
            email: req.body?.email,
            resetToken: req.body?.resetToken,
            newPassword: req.body?.newPassword
        })
    );

module.exports = {
    register,
    sendRegisterOtpHandler,
    verifyRegisterOtpHandler,
    sendForgotPasswordOtpHandler,
    verifyForgotPasswordOtpHandler,
    resetPasswordHandler,
    login,
    loginV1,
    loginWithGoogle,
    getCurrentSession,
    logout
};

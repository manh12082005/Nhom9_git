const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getAuthConfig } = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

const AUTH_COOKIE_NAME = "bloomify_token";
const ALLOWED_ROLES = new Set(["CUSTOMER", "ADMIN"]);
const GENERIC_LOGIN_ERROR = "Email hoặc mật khẩu không đúng";
const ACCOUNT_UNAVAILABLE_MESSAGE =
    "Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ.";
const INVALID_SESSION_MESSAGE = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn";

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
    sameSite: "lax",
    secure: isProduction,
    path: "/"
});

const extractCookie = (cookieHeader, targetName) => {
    if (typeof cookieHeader !== "string" || !cookieHeader) {
        return null;
    }

    const pairs = cookieHeader.split(";");
    for (const pair of pairs) {
        const separatorIndex = pair.indexOf("=");
        if (separatorIndex === -1) {
            continue;
        }

        const name = pair.slice(0, separatorIndex).trim();
        if (name === targetName) {
            const rawValue = pair.slice(separatorIndex + 1).trim();
            try {
                return decodeURIComponent(rawValue);
            } catch {
                return rawValue;
            }
        }
    }

    return null;
};

const formatUserResponse = (user) => ({
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role
});

const validateRegisterInput = ({ fullName, email, password }) => {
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
            return res.status(400).json({
                message: "Dữ liệu đăng ký không hợp lệ",
                errors
            });
        }

        const existingUser = await User.findOne({ email: normalizedData.email });
        if (existingUser) {
            return res.status(409).json({
                message: "Email đã được sử dụng",
                errors: {
                    email: "Email đã được sử dụng"
                }
            });
        }

        const newUser = await User.create({
            fullName: normalizedData.fullName,
            email: normalizedData.email,
            password: normalizedData.password,
            role: "CUSTOMER"
        });

        return res.status(201).json({
            message: "Đăng ký thành công, vui lòng đăng nhập",
            user: formatUserResponse(newUser)
        });
    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(409).json({
                message: "Email đã được sử dụng",
                errors: {
                    email: "Email đã được sử dụng"
                }
            });
        }

        if (error && error.name === "ValidationError") {
            return res.status(400).json({
                message: "Dữ liệu đăng ký không hợp lệ"
            });
        }

        console.error("Register error:", error ? error.message : "Unknown error");
        return res.status(500).json({
            message: "Đã có lỗi xảy ra, vui lòng thử lại sau"
        });
    }
};

const login = async (req, res) => {
    try {
        const { errors, normalizedData } = validateLoginInput(req.body || {});

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                message: "Dữ liệu đăng nhập không hợp lệ",
                errors
            });
        }

        const user = await User.findOne({ email: normalizedData.email });
        if (!user) {
            return res.status(401).json({
                message: GENERIC_LOGIN_ERROR
            });
        }

        const isPasswordValid = await user.comparePassword(normalizedData.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: GENERIC_LOGIN_ERROR
            });
        }

        if (!ALLOWED_ROLES.has(user.role)) {
            console.warn(
                `Blocked login for user ${String(user._id)} due to unsupported role.`
            );
            return res.status(403).json({
                code: "ACCOUNT_UNAVAILABLE",
                message: ACCOUNT_UNAVAILABLE_MESSAGE
            });
        }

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

        return res.status(200).json({
            message: "Đăng nhập thành công",
            user: formatUserResponse(user)
        });
    } catch (error) {
        console.error("Login error:", error ? error.message : "Unknown error");
        return res.status(500).json({
            message: "Đã có lỗi xảy ra, vui lòng thử lại sau"
        });
    }
};

const getCurrentSession = async (req, res) => {
    try {
        const token = extractCookie(req.headers.cookie, AUTH_COOKIE_NAME);
        if (!token) {
            return res.status(401).json({
                message: INVALID_SESSION_MESSAGE
            });
        }

        const { jwtSecret } = getAuthConfig();
        const payload = jwt.verify(token, jwtSecret, {
            algorithms: ["HS256"]
        });

        if (!payload || !payload.sub || !ALLOWED_ROLES.has(payload.role)) {
            return res.status(401).json({
                message: INVALID_SESSION_MESSAGE
            });
        }

        const user = await User.findById(payload.sub).select("_id fullName email role");
        if (!user || !ALLOWED_ROLES.has(user.role)) {
            return res.status(401).json({
                message: INVALID_SESSION_MESSAGE
            });
        }

        return res.status(200).json({
            user: formatUserResponse(user)
        });
    } catch (error) {
        if (
            error &&
            (error.name === "JsonWebTokenError" ||
                error.name === "TokenExpiredError" ||
                error.name === "NotBeforeError")
        ) {
            return res.status(401).json({
                message: INVALID_SESSION_MESSAGE
            });
        }

        console.error("Get session error:", error ? error.message : "Unknown error");
        return res.status(500).json({
            message: "Đã có lỗi xảy ra, vui lòng thử lại sau"
        });
    }
};

const logout = (req, res) => {
    const { isProduction } = getAuthConfig();
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions(isProduction));

    return res.status(200).json({
        message: "Đăng xuất thành công"
    });
};

module.exports = {
    register,
    login,
    getCurrentSession,
    logout
};

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const { getAuthConfig } = require("../config/env");

const AUTH_COOKIE_NAME = "bloomify_token";
const ALLOWED_ROLES = new Set(["CUSTOMER", "ADMIN"]);
const WRITE_HTTP_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const ERROR_MESSAGES = {
    UNAUTHENTICATED: "Vui lòng đăng nhập để tiếp tục.",
    FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
    ACCOUNT_UNAVAILABLE:
        "Tài khoản hiện không thể đăng nhập. Vui lòng liên hệ cửa hàng để được hỗ trợ.",
    INVALID_ORIGIN: "Yêu cầu không hợp lệ.",
    NOT_FOUND: "Không tìm thấy dữ liệu.",
    INTERNAL_ERROR: "Đã xảy ra lỗi. Vui lòng thử lại sau."
};

const sendErrorResponse = (res, statusCode, code, message, extra = {}) =>
    res.status(statusCode).json({
        message,
        error: {
            code
        },
        ...extra
    });

const logAuthRejection = ({ req, userId = null, reason }) => {
    console.warn("Access denied:", {
        route: req.originalUrl,
        method: req.method,
        userId: userId ? String(userId) : null,
        reason
    });
};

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

const getAllowedOrigins = () => {
    const { clientUrl } = getAuthConfig();
    return String(clientUrl || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
};

const verifyOrigin = (req, res, next) => {
    if (!WRITE_HTTP_METHODS.has(req.method)) {
        return next();
    }

    const requestOrigin = req.headers.origin;
    if (!requestOrigin) {
        return next();
    }

    const allowedOrigins = getAllowedOrigins();
    if (!allowedOrigins.includes(requestOrigin)) {
        logAuthRejection({
            req,
            reason: "invalid_origin"
        });
        return sendErrorResponse(
            res,
            403,
            "INVALID_ORIGIN",
            ERROR_MESSAGES.INVALID_ORIGIN
        );
    }

    return next();
};

const authenticate = async (req, res, next) => {
    try {
        const token = extractCookie(req.headers.cookie, AUTH_COOKIE_NAME);
        if (!token) {
            // The frontend checks /me on startup to discover an existing session;
            // an anonymous first visit is expected and should not look like an error.
            if (!(req.method === "GET" && req.path === "/me")) {
                logAuthRejection({ req, reason: "missing_cookie" });
            }
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                ERROR_MESSAGES.UNAUTHENTICATED
            );
        }

        const { jwtSecret } = getAuthConfig();
        let payload;
        try {
            payload = jwt.verify(token, jwtSecret, {
                algorithms: ["HS256"]
            });
        } catch (jwtError) {
            logAuthRejection({
                req,
                reason: jwtError ? jwtError.name : "jwt_invalid"
            });
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                ERROR_MESSAGES.UNAUTHENTICATED
            );
        }

        if (!payload || !payload.sub || !mongoose.isValidObjectId(payload.sub)) {
            logAuthRejection({
                req,
                userId: payload ? payload.sub : null,
                reason: "invalid_token_subject"
            });
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                ERROR_MESSAGES.UNAUTHENTICATED
            );
        }

        const user = await User.findById(payload.sub).select("_id fullName email role status");
        if (!user) {
            logAuthRejection({
                req,
                userId: payload.sub,
                reason: "user_not_found"
            });
            return sendErrorResponse(
                res,
                401,
                "UNAUTHENTICATED",
                ERROR_MESSAGES.UNAUTHENTICATED
            );
        }

        if (user.status === "INACTIVE" || !ALLOWED_ROLES.has(user.role)) {
            logAuthRejection({
                req,
                userId: user._id,
                reason: user.status === "INACTIVE" ? "account_inactive" : "unsupported_role"
            });
            return sendErrorResponse(
                res,
                403,
                "ACCOUNT_UNAVAILABLE",
                ERROR_MESSAGES.ACCOUNT_UNAVAILABLE
            );
        }

        req.user = {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
        };

        return next();
    } catch (error) {
        console.error(
            "Authentication error:",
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

const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        logAuthRejection({ req, reason: "missing_authenticated_user" });
        return sendErrorResponse(
            res,
            401,
            "UNAUTHENTICATED",
            ERROR_MESSAGES.UNAUTHENTICATED
        );
    }

    if (!allowedRoles.includes(req.user.role)) {
        logAuthRejection({
            req,
            userId: req.user.id,
            reason: "role_forbidden"
        });
        return sendErrorResponse(
            res,
            403,
            "FORBIDDEN",
            ERROR_MESSAGES.FORBIDDEN
        );
    }

    return next();
};

const isOwner = (resource, userId, ownerField = "user") => {
    if (!resource || !userId) {
        return false;
    }

    const ownerValue = resource[ownerField];
    const ownerId =
        ownerValue && ownerValue._id ? ownerValue._id : ownerValue;

    return Boolean(ownerId && String(ownerId) === String(userId));
};

const assertOwnership = (res, resource, userId, ownerField = "user") => {
    if (!isOwner(resource, userId, ownerField)) {
        sendErrorResponse(res, 404, "NOT_FOUND", ERROR_MESSAGES.NOT_FOUND);
        return false;
    }

    return true;
};

const findOwnedResource = async (
    Model,
    resourceId,
    userId,
    ownerField = "user"
) => {
    if (!mongoose.isValidObjectId(resourceId)) {
        return null;
    }

    const resource = await Model.findById(resourceId);
    if (!isOwner(resource, userId, ownerField)) {
        return null;
    }

    return resource;
};

module.exports = {
    AUTH_COOKIE_NAME,
    ALLOWED_ROLES,
    ERROR_MESSAGES,
    sendErrorResponse,
    verifyOrigin,
    authenticate,
    requireRole,
    isOwner,
    assertOwnership,
    findOwnedResource
};

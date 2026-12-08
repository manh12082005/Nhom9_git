const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendError } = require("../utils/apiResponse");

const authenticateMiddleware = async (req, res, next) => {
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
        return sendError(res, 401, "Bạn cần đăng nhập để tiếp tục.", "UNAUTHENTICATED");
    }

    if (!process.env.JWT_SECRET) {
        return sendError(res, 500, "Máy chủ chưa cấu hình xác thực.", "AUTH_CONFIG_ERROR");
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });
        const userId = payload.sub || payload.userId || payload.id;

        if (!userId) {
            return sendError(res, 401, "Phiên đăng nhập không hợp lệ.", "INVALID_SESSION");
        }

        const user = await User.findById(userId).select("_id fullName email role status").lean();
        if (!user) {
            return sendError(res, 401, "Phiên đăng nhập không còn hợp lệ.", "INVALID_SESSION");
        }
        if (user.status === "INACTIVE") {
            return sendError(res, 403, "Tài khoản đã bị vô hiệu hóa.", "ACCOUNT_INACTIVE");
        }

        req.user = {
            id: user._id.toString(),
            fullName: user.fullName,
            email: user.email,
            role: user.role
        };
        return next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return sendError(res, 401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.", "INVALID_SESSION");
        }
        return next(error);
    }
};

module.exports = authenticateMiddleware;

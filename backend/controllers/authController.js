const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const login = async (req, res) => {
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
        expiresIn: process.env.JWT_EXPIRES_IN || "8h"
    });
    return sendSuccess(res, 200, {
        token,
        user: { id: user._id.toString(), fullName: user.fullName, email: user.email, role: user.role }
    });
};

module.exports = { login };

const { sendError } = require("../utils/apiResponse");

const authorizeAdminMiddleware = (req, res, next) => {
    if (!req.user) {
        return sendError(res, 401, "Bạn cần đăng nhập để tiếp tục.", "UNAUTHENTICATED");
    }

    if (req.user.role !== "ADMIN") {
        return sendError(res, 403, "Bạn không có quyền thực hiện thao tác này.", "FORBIDDEN");
    }

    return next();
};

module.exports = authorizeAdminMiddleware;

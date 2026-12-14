const {
    ERROR_MESSAGES,
    sendErrorResponse
} = require("../middlewares/authMiddleware");
const {
    AccountServiceError,
    changeCustomerPassword,
    getCustomerProfile,
    updateCustomerProfile
} = require("../services/accountService");

const handleAccountError = (res, error, action) => {
    if (error instanceof AccountServiceError) {
        return sendErrorResponse(
            res,
            error.statusCode,
            error.code,
            error.message,
            error.errors ? { errors: error.errors } : {}
        );
    }

    if (error && error.name === "ValidationError") {
        return sendErrorResponse(
            res,
            400,
            "VALIDATION_ERROR",
            "Thông tin tài khoản không hợp lệ."
        );
    }

    console.error(
        `Account ${action} error:`,
        error ? error.message : "Unknown error"
    );
    return sendErrorResponse(
        res,
        500,
        "INTERNAL_ERROR",
        ERROR_MESSAGES.INTERNAL_ERROR
    );
};

const getProfile = async (req, res) => {
    try {
        const user = await getCustomerProfile(req.user.id);
        return res.status(200).json({ user });
    } catch (error) {
        return handleAccountError(res, error, "getProfile");
    }
};

const updateProfile = async (req, res) => {
    try {
        const user = await updateCustomerProfile(req.user.id, req.body || {});
        return res.status(200).json({
            message: "Đã cập nhật thông tin tài khoản.",
            user
        });
    } catch (error) {
        return handleAccountError(res, error, "updateProfile");
    }
};

const changePassword = async (req, res) => {
    try {
        await changeCustomerPassword(req.user.id, req.body || {});
        return res.status(200).json({
            message: "Đổi mật khẩu thành công."
        });
    } catch (error) {
        return handleAccountError(res, error, "changePassword");
    }
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};

const sendSuccess = (res, statusCode, data, meta = null) => {
    return res.status(statusCode).json({
        success: true,
        data,
        error: null,
        meta
    });
};

const sendError = (res, statusCode, message, code = null) => {
    return res.status(statusCode).json({
        success: false,
        data: null,
        error: { code, message },
        meta: null
    });
};

module.exports = { sendSuccess, sendError };

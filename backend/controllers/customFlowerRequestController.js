const { sendSuccess, sendError } = require("../utils/apiResponse");
const customFlowerRequestService = require("../services/customFlowerRequestService");

const REQUEST_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED", "REJECTED", "CANCELLED"];

const parsePagination = (query, { defaultLimit = 10, maxLimit = 100 } = {}) => {
    const pageValue = query.page;
    const limitValue = query.limit;
    if (pageValue !== undefined && (typeof pageValue !== "string" || !/^[1-9]\d*$/.test(pageValue))) {
        return { error: "Số trang không hợp lệ." };
    }
    if (limitValue !== undefined && (typeof limitValue !== "string" || !/^[1-9]\d*$/.test(limitValue))) {
        return { error: "Số dòng mỗi trang không hợp lệ." };
    }

    const page = pageValue === undefined ? 1 : Number(pageValue);
    const limit = limitValue === undefined ? defaultLimit : Number(limitValue);
    if (!Number.isSafeInteger(page) || !Number.isSafeInteger(limit) || limit > maxLimit) {
        return { error: "Thông tin phân trang không hợp lệ." };
    }
    return { page, limit };
};

const handleServiceError = (res, next, error) => {
    if (error instanceof customFlowerRequestService.CustomFlowerRequestError) {
        return sendError(res, error.statusCode, error.message, error.code);
    }
    return next(error);
};

const getAvailableFlowers = async (req, res, next) => {
    if (req.query.q !== undefined && typeof req.query.q !== "string") {
        return sendError(res, 400, "Từ khóa tìm kiếm không hợp lệ.", "VALIDATION_ERROR");
    }
    const pagination = parsePagination(req.query, { defaultLimit: 12, maxLimit: 12 });
    if (pagination.error) {
        return sendError(res, 400, pagination.error, "VALIDATION_ERROR");
    }

    try {
        const result = await customFlowerRequestService.getAvailableFlowers({
            q: req.query.q || "",
            ...pagination
        });
        return sendSuccess(res, 200, result.items, result.pagination);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const createRequest = async (req, res, next) => {
    try {
        const request = await customFlowerRequestService.createRequest({
            customerId: req.user.id,
            payload: req.body
        });
        return sendSuccess(res, 201, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const getMyRequests = async (req, res, next) => {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, pagination.error, "VALIDATION_ERROR");
    }
    try {
        const result = await customFlowerRequestService.getMyRequests({
            customerId: req.user.id,
            ...pagination
        });
        return sendSuccess(res, 200, result.items, result.pagination);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const getMyRequestById = async (req, res, next) => {
    try {
        const request = await customFlowerRequestService.getMyRequestById({
            customerId: req.user.id,
            requestId: req.params.id
        });
        return sendSuccess(res, 200, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const cancelMyRequest = async (req, res, next) => {
    try {
        const request = await customFlowerRequestService.cancelMyRequest({
            customerId: req.user.id,
            requestId: req.params.id
        });
        return sendSuccess(res, 200, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const confirmMyRequestReceived = async (req, res, next) => {
    try {
        const request = await customFlowerRequestService.confirmMyRequestReceived({
            customerId: req.user.id,
            requestId: req.params.id
        });
        return sendSuccess(res, 200, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const getAdminRequests = async (req, res, next) => {
    if (req.query.search !== undefined && typeof req.query.search !== "string") {
        return sendError(res, 400, "Từ khóa tìm kiếm không hợp lệ.", "VALIDATION_ERROR");
    }
    if (req.query.status !== undefined && req.query.status !== "" && !REQUEST_STATUSES.includes(req.query.status)) {
        return sendError(res, 400, "Trạng thái yêu cầu không hợp lệ.", "VALIDATION_ERROR");
    }
    const pagination = parsePagination(req.query);
    if (pagination.error) {
        return sendError(res, 400, pagination.error, "VALIDATION_ERROR");
    }
    try {
        const result = await customFlowerRequestService.getAdminRequests({
            search: req.query.search || "",
            status: req.query.status || undefined,
            ...pagination
        });
        return sendSuccess(res, 200, result.items, result.pagination);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const getAdminRequestById = async (req, res, next) => {
    try {
        const request = await customFlowerRequestService.getAdminRequestById({
            requestId: req.params.id
        });
        return sendSuccess(res, 200, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

const updateRequestStatus = async (req, res, next) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return sendError(res, 400, "Thông tin trạng thái không hợp lệ.", "VALIDATION_ERROR");
    }
    if (Object.keys(req.body).some((key) => !["status", "rejectionReason"].includes(key))) {
        return sendError(res, 400, "Thông tin trạng thái không hợp lệ.", "VALIDATION_ERROR");
    }
    if (req.body.status === undefined || !REQUEST_STATUSES.includes(req.body.status)) {
        return sendError(res, 400, "Trạng thái yêu cầu không hợp lệ.", "VALIDATION_ERROR");
    }
    try {
        const request = await customFlowerRequestService.updateRequestStatus({
            requestId: req.params.id,
            status: req.body.status,
            rejectionReason: req.body.rejectionReason
        });
        return sendSuccess(res, 200, request);
    } catch (error) {
        return handleServiceError(res, next, error);
    }
};

module.exports = {
    cancelMyRequest,
    confirmMyRequestReceived,
    createRequest,
    getAdminRequestById,
    getAdminRequests,
    getAvailableFlowers,
    getMyRequestById,
    getMyRequests,
    updateRequestStatus
};

const mongoose = require("mongoose");
const User = require("../models/User");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const customerFields = "_id fullName email phone createdAt status";
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCustomers = async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = { role: "CUSTOMER" };
    if (["ACTIVE", "INACTIVE"].includes(req.query.status)) filter.status = req.query.status;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
        const pattern = { $regex: escapeRegExp(search), $options: "i" };
        filter.$or = [{ fullName: pattern }, { email: pattern }, { phone: pattern }];
    }

    const [customers, total] = await Promise.all([
        User.find(filter).select(customerFields).sort({ createdAt: -1 })
            .skip((page - 1) * limit).limit(limit).lean(),
        User.countDocuments(filter)
    ]);
    return sendSuccess(res, 200, customers, { page, limit, total, totalPages: Math.ceil(total / limit) });
};

const getCustomer = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.customerId)) {
        return sendError(res, 400, "Mã khách hàng không hợp lệ.", "INVALID_ID");
    }
    const customer = await User.findOne({ _id: req.params.customerId, role: "CUSTOMER" })
        .select(customerFields).lean();
    if (!customer) return sendError(res, 404, "Không tìm thấy khách hàng.", "NOT_FOUND");
    return sendSuccess(res, 200, customer);
};

const updateCustomerStatus = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.customerId)) {
        return sendError(res, 400, "Mã khách hàng không hợp lệ.", "INVALID_ID");
    }
    if (!["ACTIVE", "INACTIVE"].includes(req.body.status)) {
        return sendError(res, 400, "Trạng thái phải là ACTIVE hoặc INACTIVE.", "VALIDATION_ERROR");
    }
    const customer = await User.findOneAndUpdate(
        { _id: req.params.customerId, role: "CUSTOMER" },
        { status: req.body.status },
        { new: true, runValidators: true }
    ).select(customerFields).lean();
    if (!customer) return sendError(res, 404, "Không tìm thấy khách hàng.", "NOT_FOUND");
    return sendSuccess(res, 200, customer);
};

module.exports = { getCustomers, getCustomer, updateCustomerStatus };

const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const categoryFields = "_id name description image status createdAt updatedAt";
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toAdminCategoryStatus = (status) =>
    status === "Inactive" || status === "INACTIVE" ? "INACTIVE" : "ACTIVE";

const toDbCategoryStatus = (status) =>
    status === "INACTIVE" || status === "Inactive" ? "Inactive" : "Active";

const serializeAdminCategory = (category) => ({
    ...category,
    status: toAdminCategoryStatus(category.status)
});

const parsePagination = (query) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
    return { page, limit, skip: (page - 1) * limit };
};

const getAdminCategories = async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.status === "ACTIVE") {
        filter.status = { $in: ["ACTIVE", "Active"] };
    } else if (req.query.status === "INACTIVE") {
        filter.status = { $in: ["INACTIVE", "Inactive"] };
    }
    if (req.query.search?.trim()) {
        filter.name = { $regex: escapeRegExp(req.query.search.trim()), $options: "i" };
    }

    const [categories, total] = await Promise.all([
        Category.find(filter).select(categoryFields).sort({ name: 1 }).skip(skip).limit(limit).lean(),
        Category.countDocuments(filter)
    ]);

    const productCounts = await Product.aggregate([
        { $match: { category: { $in: categories.map((category) => category._id) } } },
        { $group: { _id: "$category", count: { $sum: 1 } } }
    ]);
    const countsByCategory = new Map(productCounts.map((entry) => [entry._id.toString(), entry.count]));

    return sendSuccess(res, 200, categories.map((category) => ({
        ...serializeAdminCategory(category),
        productCount: countsByCategory.get(category._id.toString()) || 0
    })), { page, limit, total, totalPages: Math.ceil(total / limit) });
};

const getActiveCategories = async (_req, res) => {
    const categories = await Category.find({ status: { $in: ["ACTIVE", "Active"] } })
        .select(categoryFields)
        .sort({ name: 1 })
        .lean();
    return sendSuccess(res, 200, categories.map(serializeAdminCategory));
};

const getAdminCategory = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.categoryId)) {
        return sendError(res, 400, "Mã danh mục không hợp lệ.", "INVALID_ID");
    }
    const category = await Category.findById(req.params.categoryId).select(categoryFields).lean();
    if (!category) return sendError(res, 404, "Không tìm thấy danh mục.", "NOT_FOUND");
    return sendSuccess(res, 200, serializeAdminCategory(category));
};

const createCategory = async (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (!name) return sendError(res, 400, "Tên danh mục là bắt buộc.", "VALIDATION_ERROR");

    try {
        const category = await Category.create({
            name,
            description: typeof req.body.description === "string" ? req.body.description.trim() : "",
            image: typeof req.body.image === "string" ? req.body.image.trim() : "",
            status: "Active"
        });
        const created = await Category.findById(category._id).select(categoryFields).lean();
        return sendSuccess(res, 201, serializeAdminCategory(created));
    } catch (error) {
        if (error.code === 11000) return sendError(res, 409, "Tên danh mục đã tồn tại.", "DUPLICATE_NAME");
        if (error.name === "ValidationError") return sendError(res, 400, "Thông tin danh mục không hợp lệ.", "VALIDATION_ERROR");
        throw error;
    }
};

const updateCategory = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.categoryId)) {
        return sendError(res, 400, "Mã danh mục không hợp lệ.", "INVALID_ID");
    }
    const updates = {};
    for (const field of ["name", "description", "image"]) {
        if (req.body[field] !== undefined) {
            if (typeof req.body[field] !== "string") return sendError(res, 400, "Thông tin danh mục không hợp lệ.", "VALIDATION_ERROR");
            updates[field] = req.body[field].trim();
        }
    }
    if (updates.name !== undefined && !updates.name) return sendError(res, 400, "Tên danh mục là bắt buộc.", "VALIDATION_ERROR");
    if (!Object.keys(updates).length) return sendError(res, 400, "Không có thông tin nào để cập nhật.", "EMPTY_UPDATE");

    try {
        const category = await Category.findByIdAndUpdate(req.params.categoryId, updates, {
            new: true,
            runValidators: true,
            select: categoryFields
        }).lean();
        if (!category) return sendError(res, 404, "Không tìm thấy danh mục.", "NOT_FOUND");
        return sendSuccess(res, 200, serializeAdminCategory(category));
    } catch (error) {
        if (error.code === 11000) return sendError(res, 409, "Tên danh mục đã tồn tại.", "DUPLICATE_NAME");
        if (error.name === "ValidationError") return sendError(res, 400, "Thông tin danh mục không hợp lệ.", "VALIDATION_ERROR");
        throw error;
    }
};

const updateCategoryStatus = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.categoryId)) {
        return sendError(res, 400, "Mã danh mục không hợp lệ.", "INVALID_ID");
    }
    if (!["ACTIVE", "INACTIVE"].includes(req.body.status)) {
        return sendError(res, 400, "Trạng thái phải là ACTIVE hoặc INACTIVE.", "VALIDATION_ERROR");
    }
    const category = await Category.findByIdAndUpdate(
        req.params.categoryId,
        { status: toDbCategoryStatus(req.body.status) },
        { new: true, runValidators: true, select: categoryFields }
    ).lean();
    if (!category) return sendError(res, 404, "Không tìm thấy danh mục.", "NOT_FOUND");
    return sendSuccess(res, 200, serializeAdminCategory(category));
};

module.exports = {
    getAdminCategories,
    getActiveCategories,
    getAdminCategory,
    createCategory,
    updateCategory,
    updateCategoryStatus
};

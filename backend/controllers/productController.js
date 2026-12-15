const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const productFields = "_id name description price productType isFeatured image category availability createdAt updatedAt";
const productTypes = ["INDIVIDUAL_FLOWER", "READY_MADE_BOUQUET"];
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parsePagination = (query) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 12));
    return { page, limit, skip: (page - 1) * limit };
};

const getProducts = async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { availability: "AVAILABLE" };
    if (mongoose.isValidObjectId(req.query.category)) filter.category = req.query.category;
    if (req.query.search?.trim()) {
        filter.name = { $regex: escapeRegExp(req.query.search.trim()), $options: "i" };
    }

    const sort = req.query.sort === "price_asc"
        ? { price: 1 }
        : req.query.sort === "price_desc"
            ? { price: -1 }
            : { createdAt: -1 };

    const [products, total] = await Promise.all([
        Product.find(filter).select(productFields).populate("category", "name").sort(sort).skip(skip).limit(limit).lean(),
        Product.countDocuments(filter)
    ]);
    return sendSuccess(res, 200, products.map(serializeAdminProduct), { page, limit, total, totalPages: Math.ceil(total / limit) });
};

const getProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return sendError(res, 400, "Mã sản phẩm không hợp lệ.", "INVALID_ID");
    }
    const product = await Product.findOne({ _id: req.params.productId, availability: "AVAILABLE" })
        .select(productFields)
        .populate("category", "name")
        .lean();
    if (!product) return sendError(res, 404, "Không tìm thấy sản phẩm khả dụng.", "NOT_FOUND");
    return sendSuccess(res, 200, product);
};

const getAdminProducts = async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (["AVAILABLE", "UNAVAILABLE"].includes(req.query.availability)) {
        filter.availability = req.query.availability;
    }
    if (mongoose.isValidObjectId(req.query.category)) filter.category = req.query.category;
    if (req.query.search?.trim()) {
        filter.name = { $regex: escapeRegExp(req.query.search.trim()), $options: "i" };
    }
    const [products, total] = await Promise.all([
        Product.find(filter).select(productFields)
            .populate("category", "name status")
            .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
        Product.countDocuments(filter)
    ]);
    return sendSuccess(res, 200, products.map(serializeAdminProduct), { page, limit, total, totalPages: Math.ceil(total / limit) });
};

const getAdminProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return sendError(res, 400, "Mã sản phẩm không hợp lệ.", "INVALID_ID");
    }
    const product = await Product.findById(req.params.productId)
        .select(productFields)
        .populate("category", "name status")
        .lean();
    if (!product) return sendError(res, 404, "Không tìm thấy sản phẩm.", "NOT_FOUND");
    return sendSuccess(res, 200, serializeAdminProduct(product));
};

const validateProductInput = (body) => {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const price = Number(body.price);
    const categoryId = body.category;
    const productType = body.productType === undefined
        ? "READY_MADE_BOUQUET"
        : body.productType;
    const isFeatured = body.isFeatured === undefined ? false : body.isFeatured;
    if (!name || !Number.isFinite(price) || price < 0 || !mongoose.isValidObjectId(categoryId)) {
        return { error: "Tên, giá hợp lệ và danh mục là bắt buộc." };
    }
    if (!productTypes.includes(productType)) {
        return { error: "Vui lòng chọn loại sản phẩm hợp lệ." };
    }
    if (typeof isFeatured !== "boolean") {
        return { error: "Trạng thái sản phẩm nổi bật không hợp lệ." };
    }
    if (isFeatured && productType !== "READY_MADE_BOUQUET") {
        return { error: "Chỉ bó hoa thành phẩm mới được chọn làm sản phẩm nổi bật." };
    }
    for (const field of ["description", "image"]) {
        if (body[field] !== undefined && typeof body[field] !== "string") {
            return { error: `Trường ${field} không hợp lệ.` };
        }
    }
    return {
        value: {
            name,
            price,
            productType,
            isFeatured,
            category: categoryId,
            description: typeof body.description === "string" ? body.description.trim() : "",
            image: typeof body.image === "string" ? body.image.trim() : ""
        }
    };
};

const isCategoryActive = (status) => status === "ACTIVE" || status === "Active";

const serializeAdminProduct = (product) => {
    if (!product) {
        return product;
    }

    const featuredProduct = { ...product, isFeatured: product.isFeatured === true };
    if (!product.category || typeof product.category !== "object") return featuredProduct;

    const rawStatus = product.category.status;
    return {
        ...featuredProduct,
        category: {
            ...product.category,
            status: rawStatus === "Inactive" || rawStatus === "INACTIVE" ? "INACTIVE" : "ACTIVE"
        }
    };
};

const createProduct = async (req, res) => {
    const parsed = validateProductInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error, "VALIDATION_ERROR");
    const category = await Category.findById(parsed.value.category).select("_id status").lean();
    if (!category) return sendError(res, 404, "Không tìm thấy danh mục.", "CATEGORY_NOT_FOUND");
    if (!isCategoryActive(category.status)) {
        return sendError(res, 400, "Không thể tạo sản phẩm trong danh mục Inactive.", "CATEGORY_INACTIVE");
    }

    const product = await Product.create({
        ...parsed.value,
        availability: "AVAILABLE",
        status: "Available"
    });
    const result = await Product.findById(product._id).select(productFields).populate("category", "name status").lean();
    return sendSuccess(res, 201, serializeAdminProduct(result));
};

const updateProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return sendError(res, 400, "Mã sản phẩm không hợp lệ.", "INVALID_ID");
    }
    const current = await Product.findById(req.params.productId).select("category availability isFeatured");
    if (!current) return sendError(res, 404, "Không tìm thấy sản phẩm.", "NOT_FOUND");

    const parsed = validateProductInput({ ...current.toObject(), ...req.body });
    if (parsed.error) return sendError(res, 400, parsed.error, "VALIDATION_ERROR");
    const isKeepingCurrentCategory = current.category.toString() === parsed.value.category.toString();
    const category = await Category.findById(parsed.value.category).select("_id status").lean();
    if (!category) return sendError(res, 404, "Không tìm thấy danh mục.", "CATEGORY_NOT_FOUND");
    if (!isKeepingCurrentCategory && !isCategoryActive(category.status)) {
        return sendError(res, 400, "Không thể chuyển sản phẩm sang danh mục Inactive.", "CATEGORY_INACTIVE");
    }

    const product = await Product.findByIdAndUpdate(req.params.productId, {
        ...parsed.value,
        status: current.availability === "UNAVAILABLE" ? "Unavailable" : "Available"
    }, {
        new: true,
        runValidators: true
    }).select(productFields).populate("category", "name status").lean();
    return sendSuccess(res, 200, serializeAdminProduct(product));
};

const updateProductAvailability = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return sendError(res, 400, "Mã sản phẩm không hợp lệ.", "INVALID_ID");
    }
    if (!["AVAILABLE", "UNAVAILABLE"].includes(req.body.availability)) {
        return sendError(res, 400, "Trạng thái phải là AVAILABLE hoặc UNAVAILABLE.", "VALIDATION_ERROR");
    }
    const nextAvailability = req.body.availability;
    const product = await Product.findByIdAndUpdate(
        req.params.productId,
        {
            availability: nextAvailability,
            status: nextAvailability === "AVAILABLE" ? "Available" : "Unavailable"
        },
        { new: true, runValidators: true }
    ).select(productFields).populate("category", "name status").lean();
    if (!product) return sendError(res, 404, "Không tìm thấy sản phẩm.", "NOT_FOUND");
    return sendSuccess(res, 200, serializeAdminProduct(product));
};

const deleteProduct = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) {
        return sendError(res, 400, "Mã sản phẩm không hợp lệ.", "INVALID_ID");
    }

    const product = await Product.findByIdAndUpdate(
        req.params.productId,
        { availability: "UNAVAILABLE", status: "Unavailable" },
        { new: true, runValidators: true }
    ).select(productFields).populate("category", "name status").lean();

    if (!product) return sendError(res, 404, "Không tìm thấy sản phẩm.", "NOT_FOUND");
    return sendSuccess(res, 200, serializeAdminProduct(product));
};

const publicCatalogController = require("./publicCatalogController");
const { getCategories, getCatalog, getProductDetail } = publicCatalogController;

module.exports = {
    getProducts,
    getProduct,
    getAdminProducts,
    getAdminProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    updateProductAvailability,
    getCategories,
    getCatalog,
    getProductDetail
};

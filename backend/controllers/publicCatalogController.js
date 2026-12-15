const mongoose = require("mongoose");
const productService = require("../services/productService");

const getCatalog = async (req, res) => {
    const { q = "", categoryId, sort, productType, isFeatured: featuredValue, page: pageValue, limit: limitValue } = req.query;
    if (typeof q !== "string") return res.status(400).json({ message: "Invalid search query." });
    if (categoryId !== undefined && (typeof categoryId !== "string" || !mongoose.isValidObjectId(categoryId))) {
        return res.status(400).json({ message: "Invalid category ID." });
    }
    if (sort !== undefined && !["price_asc", "price_desc", "createdAt_desc"].includes(sort)) {
        return res.status(400).json({ message: "Invalid sort order." });
    }
    if (productType !== undefined && !["INDIVIDUAL_FLOWER", "READY_MADE_BOUQUET"].includes(productType)) {
        return res.status(400).json({ message: "Invalid product type." });
    }
    if (featuredValue !== undefined && !["true", "false"].includes(featuredValue)) {
        return res.status(400).json({ message: "Invalid featured filter." });
    }
    const isFeatured = featuredValue === undefined ? undefined : featuredValue === "true";

    let limit = 12;
    if (limitValue !== undefined) {
        if (typeof limitValue !== "string" || !/^[1-9]\d*$/.test(limitValue)) {
            return res.status(400).json({ message: "Invalid page size." });
        }
        limit = Number(limitValue);
        if (!Number.isSafeInteger(limit) || limit > 12) {
            return res.status(400).json({ message: "Invalid page size." });
        }
    }

    let page = 1;
    if (pageValue !== undefined) {
        if (typeof pageValue !== "string" || !/^[1-9]\d*$/.test(pageValue)) {
            return res.status(400).json({ message: "Invalid page number." });
        }
        page = Number(pageValue);
        if (!Number.isSafeInteger(page)) return res.status(400).json({ message: "Invalid page number." });
    }

    try {
        return res.status(200).json(await productService.getPublicCatalog({ q, categoryId, sort, productType, isFeatured, page, limit }));
    } catch (error) {
        console.error("Failed to get public catalog:", error.message);
        return res.status(500).json({ message: "Unable to load the catalog." });
    }
};

const getCategories = async (_req, res) => {
    try {
        return res.status(200).json(await productService.getPublicCategories());
    } catch (error) {
        console.error("Failed to get public categories:", error.message);
        return res.status(500).json({ message: "Unable to load categories." });
    }
};

const getProductDetail = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Product not found." });
    try {
        const product = await productService.getPublicProductById(req.params.id);
        return product
            ? res.status(200).json(product)
            : res.status(404).json({ message: "Product not found." });
    } catch (error) {
        console.error("Failed to get public product detail:", error.message);
        return res.status(500).json({ message: "Unable to load product details." });
    }
};

module.exports = { getCategories, getCatalog, getProductDetail };

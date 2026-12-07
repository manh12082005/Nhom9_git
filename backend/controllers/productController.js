const mongoose = require("mongoose");
const productService = require("../services/productService");

const getCatalog = async (req, res) => {
    const { q = "", categoryId, sort, page: pageValue } = req.query;

    if (typeof q !== "string") {
        return res.status(400).json({ message: "Invalid search query." });
    }

    if (categoryId !== undefined
        && (typeof categoryId !== "string" || !mongoose.isValidObjectId(categoryId))) {
        return res.status(400).json({ message: "Invalid category ID." });
    }

    if (sort !== undefined && !["price_asc", "price_desc"].includes(sort)) {
        return res.status(400).json({ message: "Invalid sort order." });
    }

    let page = 1;
    if (pageValue !== undefined) {
        if (typeof pageValue !== "string" || !/^[1-9]\d*$/.test(pageValue)) {
            return res.status(400).json({ message: "Invalid page number." });
        }

        page = Number(pageValue);
        if (!Number.isSafeInteger(page)) {
            return res.status(400).json({ message: "Invalid page number." });
        }
    }

    try {
        const catalog = await productService.getPublicCatalog({ q, categoryId, sort, page });
        return res.status(200).json(catalog);
    } catch (error) {
        console.error("Failed to get public catalog:", error);
        return res.status(500).json({ message: "Unable to load the catalog." });
    }
};

const getCategories = async (req, res) => {
    try {
        const categories = await productService.getPublicCategories();
        return res.status(200).json(categories);
    } catch (error) {
        console.error("Failed to get public categories:", error);
        return res.status(500).json({ message: "Unable to load categories." });
    }
};

const getProductDetail = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ message: "Product not found." });
    }

    try {
        const product = await productService.getPublicProductById(id);

        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        return res.status(200).json(product);
    } catch (error) {
        console.error("Failed to get public product detail:", error);
        return res.status(500).json({ message: "Unable to load product details." });
    }
};

module.exports = {
    getCategories,
    getCatalog,
    getProductDetail
};

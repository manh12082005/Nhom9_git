const Product = require("../models/Product");
const Category = require("../models/Category");

const publicCategoryFields = "name status parentCategory";

const toPublicProduct = (product, includeDescription = false) => {
    const category = product.category && typeof product.category === "object"
        ? {
            _id: product.category._id,
            name: product.category.name,
            parentCategory: product.category.parentCategory
                && typeof product.category.parentCategory === "object"
                ? {
                    _id: product.category.parentCategory._id,
                    name: product.category.parentCategory.name
                }
                : null
        }
        : null;

    const publicProduct = {
        _id: product._id,
        name: product.name,
        price: product.price,
        image: product.image,
        category
    };

    if (includeDescription) {
        publicProduct.description = product.description;
    }

    return publicProduct;
};

const isPubliclyVisible = (product) => Boolean(
    product
    && product.status === "Available"
    && product.category
    && typeof product.category === "object"
    && product.category.status === "Active"
    && (!product.category.parentCategory
        || (typeof product.category.parentCategory === "object"
            && product.category.parentCategory.status === "Active"))
);

const toCategoryTree = (categories) => {
    const categoriesById = new Map(
        categories.map((category) => [category._id.toString(), { ...category, children: [] }])
    );
    const roots = [];

    for (const category of categoriesById.values()) {
        if (!category.parentCategory) {
            roots.push(category);
            continue;
        }

        const parent = categoriesById.get(category.parentCategory.toString());
        if (parent) {
            parent.children.push(category);
        }
    }

    const rootOrder = ["Hoa thả bình", "Hoa thành phẩm", "Hoa sự kiện"];
    const childOrder = {
        "Hoa thành phẩm": ["Lẵng hoa", "Kệ hoa", "Bó hoa", "Giỏ hoa"],
        "Hoa sự kiện": ["Lễ Tết", "Valentine", "20/11", "Sinh nhật", "Khai trương", "Chúc mừng"]
    };
    const compareNames = (order) => (left, right) => {
        const leftIndex = order.indexOf(left.name);
        const rightIndex = order.indexOf(right.name);
        return (leftIndex === -1 ? order.length : leftIndex)
            - (rightIndex === -1 ? order.length : rightIndex);
    };

    roots.sort(compareNames(rootOrder));

    return roots.map((root) => ({
        _id: root._id,
        name: root.name,
        children: root.children
            .sort(compareNames(childOrder[root.name] || []))
            .map((child) => ({ _id: child._id, name: child.name, children: [] }))
    }));
};

const getPublicCategories = async () => {
    const categories = await Category.find({ status: "Active" })
        .select("_id name parentCategory")
        .lean();

    return toCategoryTree(categories);
};

const getPublicCatalog = async (categoryId) => {
    let categoryIds;

    if (categoryId) {
        const category = await Category.findOne({ _id: categoryId, status: "Active" })
            .select("_id parentCategory");

        if (!category) {
            return [];
        }

        categoryIds = [category._id];
        if (!category.parentCategory) {
            const childCategories = await Category.find({
                parentCategory: category._id,
                status: "Active"
            }).select("_id");
            categoryIds.push(...childCategories.map((child) => child._id));
        }
    }

    const query = { status: "Available" };
    if (categoryIds) {
        query.category = { $in: categoryIds };
    }

    const products = await Product.find(query)
        .populate({
            path: "category",
            select: publicCategoryFields,
            populate: { path: "parentCategory", select: "name status" }
        });

    return products.filter(isPubliclyVisible).map((product) => toPublicProduct(product));
};

const getPublicProductById = async (productId) => {
    const product = await Product.findOne({ _id: productId, status: "Available" })
        .populate({
            path: "category",
            select: publicCategoryFields,
            populate: { path: "parentCategory", select: "name status" }
        });

    if (!isPubliclyVisible(product)) {
        return null;
    }

    return toPublicProduct(product, true);
};

module.exports = {
    getPublicCategories,
    getPublicCatalog,
    getPublicProductById,
    isPubliclyVisible,
    toCategoryTree,
    toPublicProduct
};

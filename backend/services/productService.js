const Product = require("../models/Product");
const Category = require("../models/Category");

const publicCategoryFields = "name status parentCategory";
const catalogPageSize = 12;

const escapeRegularExpression = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
        productType: product.productType,
        image: product.image,
        category
    };

    if (product.createdAt) {
        publicProduct.createdAt = product.createdAt;
    }

    if (includeDescription) {
        publicProduct.description = product.description;
    }

    return publicProduct;
};

const isCategoryActive = (status) => status === "Active" || status === "ACTIVE";

const isPubliclyVisible = (product) => Boolean(
    product
    && product.status === "Available"
    && product.availability !== "UNAVAILABLE"
    && product.category
    && typeof product.category === "object"
    && isCategoryActive(product.category.status)
    && (!product.category.parentCategory
        || (typeof product.category.parentCategory === "object"
            && isCategoryActive(product.category.parentCategory.status)))
);

const toCategoryTree = (categories) => {
    const categoriesById = new Map(
        categories.map((category) => [
            category._id.toString(),
            { ...category, image: category.image || "", description: category.description || "", children: [] }
        ])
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
        image: root.image,
        description: root.description,
        children: root.children
            .sort(compareNames(childOrder[root.name] || []))
            .map((child) => ({
                _id: child._id,
                name: child.name,
                image: child.image,
                description: child.description,
                children: []
            }))
    }));
};

const getPublicCategories = async () => {
    const categories = await Category.find({ status: "Active" })
        .select("_id name description image parentCategory")
        .lean();

    return toCategoryTree(categories);
};

const getPublicCatalog = async ({
    q = "",
    categoryId,
    sort,
    page = 1,
    limit = catalogPageSize,
    productType,
    isFeatured,
    includeDescription = false
} = {}) => {
    const activeCategories = await Category.find({ status: "Active" })
        .select("_id parentCategory")
        .lean();
    const activeCategoriesById = new Map(
        activeCategories.map((category) => [category._id.toString(), category])
    );
    const visibleCategories = activeCategories.filter((category) => (
        !category.parentCategory
        || activeCategoriesById.has(category.parentCategory.toString())
    ));

    let categoryIds = visibleCategories.map((category) => category._id);
    if (categoryId) {
        const selectedCategory = activeCategoriesById.get(categoryId.toString());
        const isVisibleCategory = visibleCategories.some(
            (category) => category._id.toString() === categoryId.toString()
        );

        if (!selectedCategory || !isVisibleCategory) {
            categoryIds = [];
        } else if (!selectedCategory.parentCategory) {
            categoryIds = visibleCategories
                .filter((category) => (
                    category._id.toString() === categoryId.toString()
                    || category.parentCategory?.toString() === categoryId.toString()
                ))
                .map((category) => category._id);
        } else {
            categoryIds = [selectedCategory._id];
        }
    }

    const query = {
        status: "Available",
        category: { $in: categoryIds }
    };
    if (productType) {
        query.productType = productType;
    }
    if (isFeatured === true) {
        query.isFeatured = true;
    } else if (isFeatured === false) {
        query.isFeatured = { $ne: true };
    }
    const searchTerm = q.trim();
    if (searchTerm) {
        query.name = {
            $regex: escapeRegularExpression(searchTerm),
            $options: "i"
        };
    }

    const totalItems = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);
    const pagination = {
        page,
        pageSize: limit,
        totalItems,
        totalPages
    };

    if (totalItems === 0 || page > totalPages) {
        return { items: [], pagination };
    }

    const productQuery = Product.find(query);
    if (sort === "price_asc") {
        productQuery.sort({ price: 1, _id: 1 });
    } else if (sort === "price_desc") {
        productQuery.sort({ price: -1, _id: 1 });
    } else if (sort === "createdAt_desc") {
        productQuery.sort({ createdAt: -1, _id: 1 });
    }

    const products = await productQuery
        .skip((page - 1) * limit)
        .limit(limit)
        .populate({
            path: "category",
            select: publicCategoryFields,
            populate: { path: "parentCategory", select: "name status" }
        });

    return {
        items: products
            .filter(isPubliclyVisible)
            .map((product) => toPublicProduct(product, includeDescription)),
        pagination
    };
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

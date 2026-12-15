const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");
const productService = require("../services/productService");
const productController = require("../controllers/productController");

const {
    getPublicCatalog,
    isPubliclyVisible,
    toCategoryTree,
    toPublicProduct
} = productService;

test("catalog visibility accepts only Available products in Active categories", () => {
    const availableProduct = {
        status: "Available",
        category: { _id: "category-1", name: "Birthday", status: "Active" }
    };
    const unavailableProduct = {
        status: "Unavailable",
        category: { _id: "category-1", name: "Birthday", status: "Active" }
    };
    const inactiveCategoryProduct = {
        status: "Available",
        category: { _id: "category-2", name: "Old Collection", status: "Inactive" }
    };
    const inactiveParentProduct = {
        status: "Available",
        category: {
            _id: "category-3",
            name: "Bó hoa",
            status: "Active",
            parentCategory: { _id: "parent-1", status: "Inactive" }
        }
    };

    assert.equal(isPubliclyVisible(availableProduct), true);
    assert.equal(isPubliclyVisible(unavailableProduct), false);
    assert.equal(isPubliclyVisible(inactiveCategoryProduct), false);
    assert.equal(isPubliclyVisible(inactiveParentProduct), false);
});

test("catalog visibility safely excludes products with a missing category", () => {
    assert.equal(isPubliclyVisible({ status: "Available", category: null }), false);
});

test("category tree nests children under their parent", () => {
    const categories = toCategoryTree([
        { _id: "basket", name: "Giỏ hoa", image: "/uploads/basket.jpg", description: "Bó hoa trong giỏ", parentCategory: "finished" },
        { _id: "events", name: "Hoa sự kiện", parentCategory: null },
        { _id: "finished", name: "Hoa thành phẩm", image: "/uploads/finished.jpg", description: "Hoa thành phẩm", parentCategory: null },
        { _id: "bouquet", name: "Bó hoa", parentCategory: "finished" },
        { _id: "stand", name: "Kệ hoa", parentCategory: "finished" },
        { _id: "vase", name: "Hoa thả bình", parentCategory: null },
        { _id: "basket-arrangement", name: "Lẵng hoa", parentCategory: "finished" },
    ]);

    assert.deepEqual(categories.map(({ name }) => name), [
        "Hoa thả bình",
        "Hoa thành phẩm",
        "Hoa sự kiện",
    ]);
    assert.equal(categories[1].name, "Hoa thành phẩm");
    assert.deepEqual(categories[1].children.map(({ name }) => name), [
        "Lẵng hoa",
        "Kệ hoa",
        "Bó hoa",
        "Giỏ hoa",
    ]);
    assert.equal(categories[1].image, "/uploads/finished.jpg");
    assert.equal(categories[1].description, "Hoa thành phẩm");
    assert.equal(categories[1].children[3].image, "/uploads/basket.jpg");
    assert.equal(categories[1].children[3].description, "Bó hoa trong giỏ");
});

test("public product mapping excludes stock and status", () => {
    const product = {
        _id: "product-1",
        name: "Red Rose Bouquet",
        description: "A bouquet of red roses",
        price: 350000,
        image: "",
        createdAt: new Date("2026-03-10T00:00:00.000Z"),
        stock: 20,
        status: "Available",
        category: {
            _id: "category-1",
            name: "Love Flowers",
            status: "Active",
            parentCategory: null
        }
    };

    const publicProduct = toPublicProduct(product, true);

    assert.deepEqual(publicProduct, {
        _id: "product-1",
        name: "Red Rose Bouquet",
        price: 350000,
        image: "",
        createdAt: new Date("2026-03-10T00:00:00.000Z"),
        category: {
            _id: "category-1",
            name: "Love Flowers",
            parentCategory: null
        },
        description: "A bouquet of red roses"
    });
    assert.equal("stock" in publicProduct, false);
    assert.equal("status" in publicProduct, false);
});

const stubCatalogQueries = (t, { categories, products, totalItems }) => {
    const originalCategoryFind = Category.find;
    const originalProductFind = Product.find;
    const originalCountDocuments = Product.countDocuments;
    const calls = {};

    Category.find = (query) => {
        calls.categoryQuery = query;
        return {
            select() {
                return this;
            },
            lean: async () => categories
        };
    };
    Product.countDocuments = async (query) => {
        calls.countQuery = query;
        return totalItems;
    };
    Product.find = (query) => {
        calls.productQuery = query;
        return {
            sort(sort) {
                calls.sort = sort;
                return this;
            },
            skip(skip) {
                calls.skip = skip;
                return this;
            },
            limit(limit) {
                calls.limit = limit;
                return this;
            },
            populate: async () => products
        };
    };

    t.after(() => {
        Category.find = originalCategoryFind;
        Product.find = originalProductFind;
        Product.countDocuments = originalCountDocuments;
    });

    return calls;
};

const categoryFixtures = [
    { _id: "finished", parentCategory: null },
    { _id: "bouquets", parentCategory: "finished" },
    { _id: "orphan-child", parentCategory: "inactive-parent" }
];

const visibleProductFixture = {
    _id: "product-1",
    name: "Rose Bouquet",
    price: 250000,
    image: "/uploads/rose.jpg",
    createdAt: new Date("2026-03-10T00:00:00.000Z"),
    status: "Available",
    category: {
        _id: "bouquets",
        name: "Bó hoa",
        status: "Active",
        parentCategory: {
            _id: "finished",
            name: "Hoa thành phẩm",
            status: "Active"
        }
    }
};

test("public catalog combines case-insensitive name, parent category, sorting, and pagination", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [visibleProductFixture],
        totalItems: 13
    });

    const result = await getPublicCatalog({
        q: " Rose.* ",
        categoryId: "finished",
        sort: "price_asc",
        page: 2
    });

    assert.equal(calls.categoryQuery.status, "Active");
    assert.equal(calls.productQuery.status, "Available");
    assert.deepEqual(
        calls.productQuery.category.$in.map((id) => id.toString()),
        ["finished", "bouquets"]
    );
    assert.equal(calls.productQuery.name.$regex, "Rose\\.\\*");
    assert.equal(calls.productQuery.name.$options, "i");
    assert.deepEqual(calls.sort, { price: 1, _id: 1 });
    assert.equal(calls.skip, 12);
    assert.equal(calls.limit, 12);
    assert.deepEqual(result, {
        items: [{
            _id: "product-1",
            name: "Rose Bouquet",
            price: 250000,
            image: "/uploads/rose.jpg",
            createdAt: new Date("2026-03-10T00:00:00.000Z"),
            category: {
                _id: "bouquets",
                name: "Bó hoa",
                parentCategory: { _id: "finished", name: "Hoa thành phẩm" }
            }
        }],
        pagination: { page: 2, pageSize: 12, totalItems: 13, totalPages: 2 }
    });
});

test("public catalog sorts descending by price and uses id as tie-breaker", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [visibleProductFixture],
        totalItems: 1
    });

    await getPublicCatalog({ sort: "price_desc", page: 1 });

    assert.deepEqual(calls.sort, { price: -1, _id: 1 });
    assert.equal(calls.skip, 0);
    assert.equal(calls.limit, 12);
});

test("public catalog sorts newest first and applies a custom page size", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [visibleProductFixture],
        totalItems: 10
    });

    const result = await getPublicCatalog({
        sort: "createdAt_desc",
        limit: 8,
        page: 1
    });

    assert.deepEqual(calls.sort, { createdAt: -1, _id: 1 });
    assert.equal(calls.skip, 0);
    assert.equal(calls.limit, 8);
    assert.deepEqual(result.pagination, {
        page: 1,
        pageSize: 8,
        totalItems: 10,
        totalPages: 2
    });
});

test("public catalog treats whitespace search as absent and returns pagination for empty results", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [],
        totalItems: 0
    });

    const result = await getPublicCatalog({ q: "   ", page: 1 });

    assert.equal("name" in calls.countQuery, false);
    assert.deepEqual(result, {
        items: [],
        pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 }
    });
});

test("public catalog returns empty items when the requested page is out of range", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [],
        totalItems: 13
    });

    const result = await getPublicCatalog({ page: 3 });

    assert.equal(calls.productQuery, undefined);
    assert.deepEqual(result, {
        items: [],
        pagination: { page: 3, pageSize: 12, totalItems: 13, totalPages: 2 }
    });
});

test("custom flower catalog filters Product type and includes descriptions", async (t) => {
    const calls = stubCatalogQueries(t, {
        categories: categoryFixtures,
        products: [{
            ...visibleProductFixture,
            productType: "INDIVIDUAL_FLOWER",
            description: "Fresh red roses"
        }],
        totalItems: 1
    });

    const result = await getPublicCatalog({
        productType: "INDIVIDUAL_FLOWER",
        includeDescription: true
    });

    assert.equal(calls.productQuery.productType, "INDIVIDUAL_FLOWER");
    assert.equal(result.items[0].description, "Fresh red roses");
});

test("new Product documents default to ready-made bouquets", () => {
    const product = new Product({
        name: "Rose bouquet",
        price: 250000,
        category: new mongoose.Types.ObjectId()
    });

    assert.equal(product.productType, "READY_MADE_BOUQUET");
});

test("catalog controller rejects invalid pagination and sort values", async () => {
    const originalGetPublicCatalog = productService.getPublicCatalog;
    let serviceCalled = false;
    productService.getPublicCatalog = async () => {
        serviceCalled = true;
        return { items: [], pagination: {} };
    };

    const createResponse = () => ({
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    });

    try {
        const invalidSortResponse = createResponse();
        await productController.getCatalog(
            { query: { sort: "cheapest" } },
            invalidSortResponse
        );
        assert.equal(invalidSortResponse.statusCode, 400);

        const invalidPageResponse = createResponse();
        await productController.getCatalog(
            { query: { page: "0" } },
            invalidPageResponse
        );
        assert.equal(invalidPageResponse.statusCode, 400);

        const invalidCategoryResponse = createResponse();
        await productController.getCatalog(
            { query: { categoryId: "not-an-object-id" } },
            invalidCategoryResponse
        );
        assert.equal(invalidCategoryResponse.statusCode, 400);

        const invalidSearchResponse = createResponse();
        await productController.getCatalog(
            { query: { q: ["rose", "lily"] } },
            invalidSearchResponse
        );
        assert.equal(invalidSearchResponse.statusCode, 400);

        for (const limit of ["0", "13", "1.5", ["8"]]) {
            const invalidLimitResponse = createResponse();
            await productController.getCatalog(
                { query: { limit } },
                invalidLimitResponse
            );
            assert.equal(invalidLimitResponse.statusCode, 400);
        }
        assert.equal(serviceCalled, false);
    } finally {
        productService.getPublicCatalog = originalGetPublicCatalog;
    }
});

test("catalog controller forwards validated criteria and returns the pagination envelope", async () => {
    const originalGetPublicCatalog = productService.getPublicCatalog;
    const responseData = {
        items: [],
        pagination: { page: 1, pageSize: 8, totalItems: 13, totalPages: 2 }
    };
    let serviceCriteria;
    productService.getPublicCatalog = async (criteria) => {
        serviceCriteria = criteria;
        return responseData;
    };

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    try {
        await productController.getCatalog(
            {
                query: {
                    q: "rose",
                    categoryId: "0123456789abcdef01234567",
                    sort: "createdAt_desc",
                    page: "1",
                    limit: "8"
                }
            },
            response
        );

        assert.deepEqual(serviceCriteria, {
            q: "rose",
            categoryId: "0123456789abcdef01234567",
            sort: "createdAt_desc",
            page: 1,
            limit: 8
        });
        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.body, responseData);
    } finally {
        productService.getPublicCatalog = originalGetPublicCatalog;
    }
});

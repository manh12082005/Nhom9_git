const test = require("node:test");
const assert = require("node:assert/strict");

const {
    isPubliclyVisible,
    toCategoryTree,
    toPublicProduct
} = require("../services/productService");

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
        { _id: "basket", name: "Giỏ hoa", parentCategory: "finished" },
        { _id: "events", name: "Hoa sự kiện", parentCategory: null },
        { _id: "finished", name: "Hoa thành phẩm", parentCategory: null },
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
});

test("public product mapping excludes stock and status", () => {
    const product = {
        _id: "product-1",
        name: "Red Rose Bouquet",
        description: "A bouquet of red roses",
        price: 350000,
        image: "",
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

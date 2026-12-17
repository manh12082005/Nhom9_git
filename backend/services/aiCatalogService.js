const Category = require("../models/Category");
const Product = require("../models/Product");
const { isPubliclyVisible } = require("./productService");

const normalizeText = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

const occasions = [
    { key: "sinh nhat", label: "Sinh nhật" },
    { key: "valentine", label: "Valentine" },
    { key: "khai truong", label: "Khai trương" },
    { key: "chuc mung", label: "Chúc mừng" },
    { key: "le tet", label: "Lễ Tết" },
    { key: "20/11", label: "20/11" }
];

const parseBudget = (normalizedMessage) => {
    const match = normalizedMessage.match(
        /(?:duoi|nho hon|thap hon|toi da|khong qua|ngan sach|<=|<)\s*(\d[\d.,]*)\s*(trieu|tr|nghin|ngan|k)?/
    );
    if (!match) return null;

    const [, rawAmount, unit] = match;
    const amount = unit === "trieu" || unit === "tr"
        ? Number(rawAmount.replace(/,/g, ".")) * 1_000_000
        : unit === "nghin" || unit === "ngan" || unit === "k"
          ? Number(rawAmount.replace(/,/g, ".")) * 1_000
          : Number(rawAmount.replace(/[.,]/g, ""));
    return Number.isFinite(amount) && amount > 0 ? amount : null;
};

const parseCatalogRequest = (message) => {
    const normalizedMessage = normalizeText(message);
    const occasion = occasions.find(({ key }) => normalizedMessage.includes(key)) || null;
    const maxPrice = parseBudget(normalizedMessage);
    const hasIntent = /\b(tim|goi y|tu van|mau hoa|loai hoa|san pham)\b/.test(normalizedMessage);
    if (!occasion && maxPrice === null && !hasIntent) return null;
    return { occasion, maxPrice };
};

const getAiProductRecommendations = async ({ occasion, maxPrice, limit = 5 }) => {
    const categories = await Category.find({ status: { $in: ["Active", "ACTIVE"] } })
        .select("_id name parentCategory status")
        .lean();
    const activeCategoryIds = new Set(categories.map((category) => String(category._id)));
    const visibleCategories = categories.filter((category) => (
        !category.parentCategory || activeCategoryIds.has(String(category.parentCategory))
    ));
    const visibleCategoryIds = visibleCategories.map((category) => category._id);
    if (visibleCategoryIds.length === 0) return [];

    const query = {
        status: "Available",
        availability: { $ne: "UNAVAILABLE" },
        category: { $in: visibleCategoryIds }
    };
    if (maxPrice !== null) query.price = { $lte: maxPrice };

    const products = await Product.find(query)
        .select("_id name price description category")
        .populate({
            path: "category",
            select: "name status parentCategory",
            populate: { path: "parentCategory", select: "name status" }
        })
        .sort({ price: 1, _id: 1 })
        .limit(100)
        .lean();

    const normalizedOccasion = occasion?.key;
    return products
        .filter(isPubliclyVisible)
        .filter((product) => {
            if (!normalizedOccasion) return true;
            const searchableText = normalizeText([
                product.name,
                product.description,
                product.category?.name,
                product.category?.parentCategory?.name
            ].join(" "));
            return searchableText.includes(normalizedOccasion);
        })
        .slice(0, limit)
        .map((product) => ({
            id: String(product._id),
            name: product.name,
            price: product.price,
            category: product.category?.name || "Hoa tươi",
            description: product.description || ""
        }));
};

const formatCatalogContext = ({ request, products }) => {
    const constraints = [];
    if (request.occasion) constraints.push(`dịp ${request.occasion.label}`);
    if (request.maxPrice !== null) constraints.push(`giá không quá ${request.maxPrice} VND`);
    const title = constraints.length ? constraints.join(", ") : "đang bán";

    if (products.length === 0) {
        return `KẾT QUẢ TRA CỨU CATALOG (${title}): Không có sản phẩm phù hợp trong danh mục đang bán. Nói rõ hiện chưa tìm thấy mẫu đúng tiêu chí và có thể hỏi khách muốn nới dịp hoặc ngân sách nào. Không được tự bịa sản phẩm hay giá.`;
    }

    const lines = products.map((product) => (
        `- ${product.name} | ${product.price} VND | danh mục: ${product.category}${product.description ? ` | mô tả: ${product.description.slice(0, 180)}` : ""}`
    ));
    return `KẾT QUẢ TRA CỨU CATALOG (${title}). Chỉ được giới thiệu các mẫu dưới đây và giữ nguyên giá; không được suy diễn tồn kho ngoài trạng thái đang bán, không tự thêm mẫu/giá khác.\n${lines.join("\n")}`;
};

module.exports = {
    formatCatalogContext,
    getAiProductRecommendations,
    normalizeText,
    parseCatalogRequest,
    parseBudget
};

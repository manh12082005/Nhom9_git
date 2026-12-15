require("../config/loadEnv");

const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

const categories = [
    { key: "vase", name: "Hoa thả bình", description: "Hoa tươi để cắm bình" },
    { key: "finished", name: "Hoa thành phẩm", description: "Các thiết kế hoa làm sẵn" },
    { key: "events", name: "Hoa sự kiện", description: "Hoa dành cho dịp lễ và sự kiện" },
    { key: "bouquet", name: "Bó hoa", parent: "finished" },
    { key: "basket", name: "Giỏ hoa", parent: "finished" },
    { key: "stand", name: "Kệ hoa", parent: "finished" },
    { key: "birthday", name: "Sinh nhật", parent: "events" },
    { key: "opening", name: "Khai trương", parent: "events" },
];

const products = [
    { name: "Bó hồng đỏ cổ điển", description: "Hoa hồng đỏ được gói trang nhã, phù hợp để gửi lời yêu thương.", price: 680000, image: "/uploads/Valatine.jpg", category: "bouquet" },
    { name: "Bó cẩm tú cầu hồng", description: "Cẩm tú cầu hồng dịu dàng kết hợp cùng giấy gói sáng màu.", price: 520000, image: "/uploads/BoCamTuHong.jpg", category: "bouquet" },
    { name: "Giỏ hồng pastel", description: "Giỏ hoa tông pastel nhẹ nhàng cho những dịp đặc biệt.", price: 620000, image: "/uploads/GioHoaHong.jpg", category: "basket" },
    { name: "Bó cẩm tú cầu xanh", description: "Sắc xanh thanh lịch dành cho lời chúc mừng tinh tế.", price: 550000, image: "/uploads/CamTuXanh.jpg", category: "bouquet" },
    { name: "Bình mẫu đơn trắng", description: "Mẫu đơn trắng được sắp đặt trong bình với phong cách tối giản.", price: 820000, image: "/uploads/Peony.jpg", category: "vase" },
    { name: "Kệ hoa chúc mừng", description: "Kệ hoa tươi rực rỡ dành cho lễ khai trương và chúc mừng.", price: 1350000, image: "/uploads/Peoly.jpg", category: "stand" },
    { name: "Giỏ hoa sinh nhật", description: "Giỏ hoa nhiều sắc độ tươi sáng cho ngày sinh nhật.", price: 750000, image: "/uploads/BiNganHong.jpg", category: "birthday" },
    { name: "Bó tulip tặng thương", description: "Bó tulip thanh thoát với tông màu ấm áp.", price: 720000, image: "/uploads/Valatine.jpg", category: "bouquet" },
];

async function seedSampleCatalog() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const [categoryCount, productCount] = await Promise.all([
            Category.countDocuments(),
            Product.countDocuments(),
        ]);
        if (categoryCount > 0 || productCount > 0) {
            console.log("Không thêm dữ liệu mẫu: collection Category hoặc Product đã có dữ liệu.");
            return;
        }

        const categoryIds = new Map();
        for (const category of categories.filter((item) => !item.parent)) {
            const created = await Category.create({ name: category.name, description: category.description || "", status: "ACTIVE" });
            categoryIds.set(category.key, created._id);
        }
        for (const category of categories.filter((item) => item.parent)) {
            const created = await Category.create({
                name: category.name,
                description: category.description || "",
                parentCategory: categoryIds.get(category.parent),
                status: "ACTIVE",
            });
            categoryIds.set(category.key, created._id);
        }

        await Product.create(products.map((product) => ({
            ...product,
            category: categoryIds.get(product.category),
            availability: "AVAILABLE",
            status: "Available",
        })));
        console.log(`Đã thêm ${products.length} sản phẩm mẫu và ${categories.length} danh mục.`);
    } finally {
        await mongoose.disconnect();
    }
}

seedSampleCatalog().catch((error) => {
    console.error("Không thể thêm danh mục mẫu:", error.message);
    process.exitCode = 1;
});

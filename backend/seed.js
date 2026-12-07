
require("dotenv").config();

const mongoose = require("mongoose");

const User = require("./models/User");
const Category = require("./models/Category");
const Product = require("./models/Product");
const Cart = require("./models/Cart");
const Order = require("./models/Order");

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB!");

        // Xóa dữ liệu cũ để tạo lại dữ liệu mẫu
        await User.deleteMany({});
        await Category.deleteMany({});
        await Product.deleteMany({});
        await Cart.deleteMany({});
        await Order.deleteMany({});

        // Tạo tài khoản mẫu
        const users = await User.create([
            {
                fullName: "Bloomify Admin",
                email: "admin@bloomify.com",
                password: "123456",
                role: "ADMIN",
                status: "ACTIVE"
            },
            {
                fullName: "Demo Customer",
                email: "customer@bloomify.com",
                password: "123456",
                role: "CUSTOMER",
                status: "ACTIVE"
            }
        ]);

        // Tạo danh mục
        const categories = await Category.create([
            {
                name: "Birthday Flowers",
                description: "Flowers for birthday celebrations",
                status: "ACTIVE"
            },
            {
                name: "Love Flowers",
                description: "Romantic flowers for loved ones",
                status: "ACTIVE"
            },
            {
                name: "Opening Flowers",
                description: "Flowers for grand openings",
                status: "ACTIVE"
            },
            {
                name: "Congratulations Flowers",
                description: "Flowers for special achievements",
                status: "ACTIVE"
            }
        const [vaseFlowers, finishedFlowers, eventFlowers] = await Category.create([
            { name: "Hoa thả bình", description: "Hoa tươi để cắm bình" },
            { name: "Hoa thành phẩm", description: "Các kiểu hoa được thiết kế sẵn" },
            { name: "Hoa sự kiện", description: "Hoa dành cho dịp lễ và sự kiện" }
        ]);

        const finishedFlowerCategories = await Category.create([
            { name: "Lẵng hoa", parentCategory: finishedFlowers._id },
            { name: "Kệ hoa", parentCategory: finishedFlowers._id },
            { name: "Bó hoa", parentCategory: finishedFlowers._id },
            { name: "Giỏ hoa", parentCategory: finishedFlowers._id }
        ]);

        const eventFlowerCategories = await Category.create([
            { name: "Lễ Tết", parentCategory: eventFlowers._id },
            { name: "Valentine", parentCategory: eventFlowers._id },
            { name: "20/11", parentCategory: eventFlowers._id },
            { name: "Sinh nhật", parentCategory: eventFlowers._id },
            { name: "Khai trương", parentCategory: eventFlowers._id },
            { name: "Chúc mừng", parentCategory: eventFlowers._id }
        ]);

        // Tạo sản phẩm
        await Product.create([
            {
                name: "Red Rose Bouquet",
                description: "Beautiful red roses bouquet",
                price: 350000,
                stock: 20,
                category: categories[1]._id,
                image: "",
                availability: "AVAILABLE"
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image:  "/uploads/Peoly.jpg"
            },
            {
                name: "Pink Tulip Bouquet",
                description: "Elegant pink tulips",
                price: 450000,
                stock: 15,
                category: categories[0]._id,
                image: "",
                availability: "AVAILABLE"
                status: "Available",
                category: eventFlowerCategories[3]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Sunflower Bouquet",
                description: "Bright and cheerful sunflowers",
                price: 300000,
                stock: 25,
                category: categories[2]._id,
                image: "",
                availability: "AVAILABLE"
                status: "Unavailable",
                category: eventFlowerCategories[4]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "White Lily Bouquet",
                description: "Elegant white lily flowers",
                price: 500000,
                stock: 10,
                category: categories[3]._id,
                image: "",
                availability: "AVAILABLE"
                status: "Available",
                category: eventFlowerCategories[5]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "White Peony Vase Arrangement",
                description: "Fresh white peonies arranged for a vase",
                price: 320000,
                stock: 12,
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/Peony.jpg"
            },
            {
                name: "Pastel Rose Flower Basket",
                description: "A soft pastel rose arrangement in a decorative basket",
                price: 620000,
                stock: 8,
                status: "Available",
                category: finishedFlowerCategories[0]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Elegant White Flower Stand",
                description: "A tall white floral arrangement for special occasions",
                price: 1250000,
                stock: 5,
                status: "Available",
                category: finishedFlowerCategories[1]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Pink Tulip Basket",
                description: "Pink tulips presented in a charming flower basket",
                price: 580000,
                stock: 9,
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/GioHoaHong.jpg"
            },
            {
                name: "Lunar New Year Flower Basket",
                description: "A festive flower arrangement for Lunar New Year",
                price: 750000,
                stock: 10,
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Valentine Red Rose Bouquet",
                description: "A romantic red rose bouquet for Valentine's Day",
                price: 680000,
                stock: 14,
                status: "Available",
                category: eventFlowerCategories[1]._id,
                image: "/uploads/Valatine.jpg"
            },
            {
                name: "Teacher Appreciation Bouquet",
                description: "A thoughtful bouquet for Teachers' Day",
                price: 520000,
                stock: 10,
                status: "Available",
                category: eventFlowerCategories[2]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Grand Opening Flower Stand",
                description: "A bright standing arrangement to celebrate a grand opening",
                price: 1350000,
                stock: 6,
                status: "Available",
                category: eventFlowerCategories[4]._id,
                image: "/uploads/Peoly.jpg"
            }
        ]);

        console.log("Seed data created successfully!");

        console.log("Admin: admin@bloomify.com / 123456");
        console.log("Customer: customer@bloomify.com / 123456");

    } catch (error) {
        console.error("Seed failed:", error);
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected!");
    }
};

seedDatabase();

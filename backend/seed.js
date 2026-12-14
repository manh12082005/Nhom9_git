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
        await User.create([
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
        const [vaseFlowers, finishedFlowers, eventFlowers] = await Category.create([
            { name: "Hoa thả bình", description: "Hoa tươi để cắm bình", status: "Active" },
            { name: "Hoa thành phẩm", description: "Các kiểu hoa được thiết kế sẵn", status: "Active" },
            { name: "Hoa sự kiện", description: "Hoa dành cho dịp lễ và sự kiện", status: "Active" }
        ]);

        const finishedFlowerCategories = await Category.create([
            { name: "Lẵng hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Kệ hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Bó hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Giỏ hoa", parentCategory: finishedFlowers._id, status: "Active" }
        ]);

        const eventFlowerCategories = await Category.create([
            { name: "Lễ Tết", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Valentine", parentCategory: eventFlowers._id, status: "Active" },
            { name: "20/11", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Sinh nhật", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Khai trương", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Chúc mừng", parentCategory: eventFlowers._id, status: "Active" }
        ]);

        // Tạo sản phẩm
        await Product.create([
            {
                name: "Red Rose Bouquet",
                description: "Beautiful red roses bouquet",
                price: 350000,
                stock: 20,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Pink Tulip Bouquet",
                description: "Elegant pink tulips",
                price: 450000,
                stock: 15,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[3]._id,
                image: "/uploads/BiNganHong.jpg"
            },
            {
                name: "Sunflower Bouquet",
                description: "Bright and cheerful sunflowers",
                price: 300000,
                stock: 25,
                availability: "UNAVAILABLE",
                status: "Unavailable",
                category: eventFlowerCategories[4]._id,
                image: "/uploads/BoCamTuHong.jpg"
            },
            {
                name: "White Lily Bouquet",
                description: "Elegant white lily flowers",
                price: 500000,
                stock: 10,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[5]._id,
                image: "/uploads/CamTuXanh.jpg"
            },
            {
                name: "White Peony Vase Arrangement",
                description: "Fresh white peonies arranged for a vase",
                price: 320000,
                stock: 12,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/Peony.jpg"
            },
            {
                name: "Pastel Rose Flower Basket",
                description: "A soft pastel rose arrangement in a decorative basket",
                price: 620000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[0]._id,
                image: "/uploads/1.jpg"
            },
            {
                name: "Elegant White Flower Stand",
                description: "A tall white floral arrangement for special occasions",
                price: 1250000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[1]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Pink Tulip Basket",
                description: "Pink tulips presented in a charming flower basket",
                price: 580000,
                stock: 9,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/GioHoaHong.jpg"
            },
            {
                name: "Lunar New Year Flower Basket",
                description: "A festive flower arrangement for Lunar New Year",
                price: 750000,
                stock: 10,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Valentine Red Rose Bouquet",
                description: "A romantic red rose bouquet for Valentine's Day",
                price: 680000,
                stock: 14,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[1]._id,
                image: "/uploads/Valatine.jpg"
            },
            {
                name: "Teacher Appreciation Bouquet",
                description: "A thoughtful bouquet for Teachers' Day",
                price: 520000,
                stock: 10,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[2]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Grand Opening Flower Stand",
                description: "A bright standing arrangement to celebrate a grand opening",
                price: 1350000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[4]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Lavender and White Mixed Bouquet",
                description: "A sculptural bouquet combining white blooms with soft lavender and green accents",
                price: 1150000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864810_65825131998136103_5756597999500231213_2ff5b7a0f38de553ea55b118fca5dd28.jpg"
            },
            {
                name: "Pink Rose and Orchid Bouquet",
                description: "A statement bouquet of blush roses and white orchids wrapped in pale paper",
                price: 1650000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864830_65825131998136103_5756597999500231213_f329f121c037ec3a808676a2be5df5cb.jpg"
            },
            {
                name: "Pink Rose and Tulip Basket",
                description: "A pastel arrangement of roses and tulips presented in a handled basket",
                price: 980000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864853_65825131998136103_5756597999500231213_652c3e0ae4c4358b6c934d6c038b18e7.jpg"
            },
            {
                name: "Blush Garden Bouquet",
                description: "A soft-toned hand-tied bouquet featuring pale pink and white flowers",
                price: 1250000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864873_65825131998136103_5756597999500231213_656fef7a22e9fe02827c7981521fab1b.jpg"
            },
            {
                name: "Pink Hydrangea Basket",
                description: "A full pink hydrangea arrangement presented in a decorative basket",
                price: 1100000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864888_65825131998136103_5756597999500231213_eb8ad78a440a57e67375a208602f9f04.jpg"
            },
            {
                name: "Blush Hydrangea Vase Arrangement",
                description: "Pink hydrangeas and complementary blooms arranged in a white vase",
                price: 1200000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797172864902_65825131998136103_5756597999500231213_ed086af77fc4c411f7403854f3093f6d.jpg"
            },
            {
                name: "White and Blue Flower Basket",
                description: "White flowers with delicate blue accents arranged in a woven basket",
                price: 950000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864917_65825131998136103_5756597999500231213_2ab0a73a0a30e40c37f2ecbd44080548.jpg"
            },
            {
                name: "Dusty Pink Rose Bouquet",
                description: "A rounded bouquet of dusty pink roses finished with a soft ribbon",
                price: 1100000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864932_65825131998136103_5756597999500231213_b01a173a611dababbc77afb0d10672a7.jpg"
            },
            {
                name: "Blush and White Flower Basket",
                description: "A lush basket arrangement in gentle blush and ivory tones",
                price: 1350000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864946_65825131998136103_5756597999500231213_ae7bd7507ef371e8051ff1bcf6a87370.jpg"
            },
            {
                name: "Birthday Balloon Flower Basket",
                description: "A cheerful pastel flower basket accented with balloons for a birthday",
                price: 1500000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[3]._id,
                image: "/uploads/1797172864961_65825131998136103_5756597999500231213_8c3e395fb9a6b2c7a66fd983389dd6d7.jpg"
            },
            {
                name: "Red Rose Heart Arrangement",
                description: "A heart-shaped arrangement of red roses surrounded by pink flowers",
                price: 1800000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[1]._id,
                image: "/uploads/1797172864977_65825131998136103_5756597999500231213_7070f36ce426e3c7c3ed00ba63ac965d.jpg"
            },
            {
                name: "Pastel Tulip and Rose Bouquet",
                description: "A light pastel bouquet of tulips and roses wrapped in white paper",
                price: 1250000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864994_65825131998136103_5756597999500231213_c02d9c2a9cb0858b305ccda92214e895.jpg"
            },
            {
                name: "Pink Protea Bouquet",
                description: "A distinctive bouquet featuring pink protea blooms and fresh greenery",
                price: 1400000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172865009_65825131998136103_5756597999500231213_e4b7d0be23cb1ab7af2ed60f92ca9ab1.jpg"
            },
            {
                name: "Blush Ranunculus Bouquet",
                description: "A delicate wrapped bouquet of blush ranunculus and white flowers",
                price: 980000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172865024_65825131998136103_5756597999500231213_d4ba22f043232202284cf5a371898f43.jpg"
            },
            {
                name: "White and Lavender Vase Arrangement",
                description: "An elegant vase arrangement of white flowers with lavender accents",
                price: 1750000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797172865039_65825131998136103_5756597999500231213_bc9772bfee5cf6de948fa928162be7e7.jpg"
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

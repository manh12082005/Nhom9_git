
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
                role: "ADMIN"
            },
            {
                fullName: "Demo Customer",
                email: "customer@bloomify.com",
                password: "123456",
                role: "CUSTOMER"
            }
        ]);

        // Tạo danh mục
        const categories = await Category.create([
            {
                name: "Birthday Flowers",
                description: "Flowers for birthday celebrations"
            },
            {
                name: "Love Flowers",
                description: "Romantic flowers for loved ones"
            },
            {
                name: "Opening Flowers",
                description: "Flowers for grand openings"
            },
            {
                name: "Congratulations Flowers",
                description: "Flowers for special achievements"
            }
        ]);

        // Tạo sản phẩm
        await Product.create([
            {
                name: "Red Rose Bouquet",
                description: "Beautiful red roses bouquet",
                price: 350000,
                stock: 20,
                category: categories[1]._id,
                image: ""
            },
            {
                name: "Pink Tulip Bouquet",
                description: "Elegant pink tulips",
                price: 450000,
                stock: 15,
                category: categories[0]._id,
                image: ""
            },
            {
                name: "Sunflower Bouquet",
                description: "Bright and cheerful sunflowers",
                price: 300000,
                stock: 25,
                category: categories[2]._id,
                image: ""
            },
            {
                name: "White Lily Bouquet",
                description: "Elegant white lily flowers",
                price: 500000,
                stock: 10,
                category: categories[3]._id,
                image: ""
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


const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const connectDB = require("./config/db");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Cho phép truy cập ảnh trong thư mục uploads
app.use("/uploads", express.static(path.join(__dirname, "upload")));

// API Routes
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);

// Trang chủ
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to Bloomify Backend API!"
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();

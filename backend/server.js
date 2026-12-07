
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const adminRoutes = require("./routes/api/v1/adminRoutes");
const categoryRoutes = require("./routes/api/v1/categoryRoutes");
const productRoutes = require("./routes/api/v1/productRoutes");
const orderRoutes = require("./routes/api/v1/orderRoutes");
const authRoutes = require("./routes/api/v1/authRoutes");
const { sendError } = require("./utils/apiResponse");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to Bloomify Backend API!"
    });
});

app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/auth", authRoutes);

app.use("/api/v1", (_req, res) => {
    return sendError(res, 404, "Không tìm thấy API.", "NOT_FOUND");
});

app.use((error, _req, res, _next) => {
    console.error("API request failed:", error.message);
    return sendError(res, 500, "Đã xảy ra lỗi máy chủ.", "INTERNAL_ERROR");
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();

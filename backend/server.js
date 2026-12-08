const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { validateEnv, getAuthConfig } = require("./config/env");
const connectDB = require("./config/db");
const adminRoutes = require("./routes/api/v1/adminRoutes");
const adminCategoryRoutes = require("./routes/api/v1/categoryRoutes");
const adminProductRoutes = require("./routes/api/v1/productRoutes");
const adminOrderRoutes = require("./routes/api/v1/orderRoutes");
const adminAuthRoutes = require("./routes/api/v1/authRoutes");
const { sendError } = require("./utils/apiResponse");
const { verifyOrigin } = require("./middlewares/authMiddleware");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const productRoutes = require("./routes/productRoutes");

validateEnv();

const { clientUrl } = getAuthConfig();
const allowedOrigins = String(clientUrl || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const app = express();

app.use(
    cors({
        origin: allowedOrigins.length > 1 ? allowedOrigins : allowedOrigins[0] || false,
        credentials: true
    })
);
app.use(express.json());
app.use("/api", verifyOrigin);

app.use("/uploads", express.static(path.join(__dirname, "upload")));

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to Bloomify Backend API!"
    });
});

app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/categories", adminCategoryRoutes);
app.use("/api/v1/products", adminProductRoutes);
app.use("/api/v1/orders", adminOrderRoutes);
app.use("/api/v1/auth", adminAuthRoutes);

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

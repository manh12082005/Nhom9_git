const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { validateEnv, getAuthConfig } = require("./config/env");
const connectDB = require("./config/db");
const { verifyOrigin } = require("./middlewares/authMiddleware");
const { sendError } = require("./utils/apiResponse");

const v1AdminRoutes = require("./routes/api/v1/adminRoutes");
const v1CategoryRoutes = require("./routes/api/v1/categoryRoutes");
const v1ProductRoutes = require("./routes/api/v1/productRoutes");
const v1OrderRoutes = require("./routes/api/v1/orderRoutes");
const v1AuthRoutes = require("./routes/api/v1/authRoutes");

const accountRoutes = require("./routes/accountRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const productRoutes = require("./routes/productRoutes");
const customFlowerRequestRoutes = require("./routes/customFlowerRequestRoutes");
const adminCustomFlowerRequestRoutes = require("./routes/adminCustomFlowerRequestRoutes");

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
app.use(express.json({ limit: "9mb" }));
app.use("/api", verifyOrigin);

app.use("/uploads", express.static(path.join(__dirname, "upload")));

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/custom-flower-requests", customFlowerRequestRoutes);
app.use("/api/admin/custom-flower-requests", adminCustomFlowerRequestRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to Bloomify Backend API!"
    });
});

app.use("/api/v1/admin", v1AdminRoutes);
app.use("/api/v1/categories", v1CategoryRoutes);
app.use("/api/v1/products", v1ProductRoutes);
app.use("/api/v1/orders", v1OrderRoutes);
app.use("/api/v1/auth", v1AuthRoutes);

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

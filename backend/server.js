const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { validateEnv, getAuthConfig } = require("./config/env");
const connectDB = require("./config/db");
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

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();

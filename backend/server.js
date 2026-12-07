const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { validateEnv, getAuthConfig } = require("./config/env");
const connectDB = require("./config/db");
const { verifyOrigin } = require("./middlewares/authMiddleware");
const authRoutes = require("./routes/authRoutes");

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

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to Bloomify Backend API!"
    });
});

app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();

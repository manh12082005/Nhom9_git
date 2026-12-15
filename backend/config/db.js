const mongoose = require("mongoose");
const dns = require("node:dns");

const MAX_ATTEMPTS = 5;
const RETRY_DELAY_MS = 1000;

const getErrorCode = (error) => {
    let current = error;
    while (current) {
        if (current.code) return current.code;
        current = current.cause;
    }
    return "UNKNOWN";
};

const isTransientConnectionError = (error) => {
    let current = error;
    while (current) {
        if (["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ETIMEOUT", "EAI_AGAIN"].includes(current.code)) {
            return true;
        }
        current = current.cause;
    }
    return /querySrv.*(?:ECONNREFUSED|ECONNRESET|ETIMEDOUT|ETIMEOUT|EAI_AGAIN)/i.test(error.message || "");
};

const connectDB = async () => {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
        throw new Error("MONGODB_URI is missing. Set it in backend/.env before starting the backend.");
    }
    if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
        throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://.");
    }

    const dnsServers = (process.env.MONGODB_DNS_SERVERS || "")
        .split(",")
        .map((server) => server.trim())
        .filter(Boolean);
    if (dnsServers.length) {
        dns.setServers(dnsServers);
        console.log(`MongoDB DNS resolvers configured: ${dnsServers.join(", ")}`);
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        try {
            await mongoose.connect(uri, {
                serverSelectionTimeoutMS: 10000,
                connectTimeoutMS: 10000
            });
            console.log("MongoDB connected successfully!");
            return;
        } catch (error) {
            const code = getErrorCode(error);
            const canRetry = attempt < MAX_ATTEMPTS && isTransientConnectionError(error);

            if (!canRetry) {
                console.error(`MongoDB connection failed (${code}): ${error.message}`);
                if (/querySrv/i.test(error.message || "")) {
                    console.error("The DNS resolver could not resolve the MongoDB Atlas SRV record. Check the machine's DNS/network or Atlas hostname, then restart the backend.");
                }
                throw error;
            }

            const delay = RETRY_DELAY_MS * 2 ** (attempt - 1);
            console.error(`MongoDB connection attempt ${attempt}/${MAX_ATTEMPTS} failed (${code}); retrying in ${delay / 1000}s.`);
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }
};

module.exports = connectDB;

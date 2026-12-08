const MIN_JWT_SECRET_BYTES = 32;

const validateEnv = () => {
    const jwtSecret = process.env.JWT_SECRET;

    if (
        typeof jwtSecret !== "string" ||
        Buffer.byteLength(jwtSecret, "utf8") < MIN_JWT_SECRET_BYTES
    ) {
        console.error(
            `Configuration error: JWT_SECRET must be set and at least ${MIN_JWT_SECRET_BYTES} UTF-8 bytes.`
        );
        process.exit(1);
    }
};

const getAuthConfig = () => ({
    jwtSecret: process.env.JWT_SECRET,
    customerTokenExpiresIn: process.env.JWT_EXPIRES_IN_CUSTOMER || "7d",
    adminTokenExpiresIn: process.env.JWT_EXPIRES_IN_ADMIN || "8h",
    clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
    googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
    isProduction: process.env.NODE_ENV === "production"
});

module.exports = {
    validateEnv,
    getAuthConfig
};

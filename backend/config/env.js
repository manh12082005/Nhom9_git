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
    clientUrl:
        process.env.CORS_ORIGIN ||
        process.env.CLIENT_URL ||
        "http://localhost:5173",
    googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
    isProduction: process.env.NODE_ENV === "production"
});

const getSmtpConfig = () => {
    const user = (process.env.SMTP_USER || "").trim();
    const pass = process.env.SMTP_PASS || "";
    const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
    const port = Number(process.env.SMTP_PORT || 465);
    const secureRaw = (process.env.SMTP_SECURE || "").trim().toLowerCase();
    const secure =
        secureRaw === "true"
            ? true
            : secureRaw === "false"
              ? false
              : port === 465;
    const from =
        (process.env.EMAIL_FROM || process.env.SMTP_FROM || "").trim() ||
        (user ? `Bloomify <${user}>` : "");

    return {
        host,
        port: Number.isFinite(port) && port > 0 ? port : 465,
        secure,
        user,
        pass,
        from
    };
};

const getEmailConfig = () => {
    const provider = (process.env.EMAIL_PROVIDER || "smtp").trim().toLowerCase();
    return {
        provider,
        from: (process.env.EMAIL_FROM || process.env.SMTP_FROM || "").trim(),
        googleAppsScriptUrl: (process.env.GOOGLE_APPS_SCRIPT_URL || "").trim(),
        googleAppsScriptSecret: (process.env.GOOGLE_APPS_SCRIPT_SECRET || "").trim()
    };
};

module.exports = {
    validateEnv,
    getAuthConfig,
    getSmtpConfig,
    getEmailConfig
};

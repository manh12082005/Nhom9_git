const { createHash, randomBytes } = require("node:crypto");

const COOKIE_NAME = "bloomify_ai_session";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

const readCookie = (header, name) => {
    if (typeof header !== "string") return null;
    for (const chunk of header.split(";")) {
        const separator = chunk.indexOf("=");
        if (separator < 0 || chunk.slice(0, separator).trim() !== name) continue;
        try {
            return decodeURIComponent(chunk.slice(separator + 1).trim());
        } catch {
            return null;
        }
    }
    return null;
};

const hashSession = (sessionId) => createHash("sha256").update(sessionId).digest("hex");

const aiGuestSessionMiddleware = (req, res, next) => {
    let sessionId = readCookie(req.headers.cookie, COOKIE_NAME);
    if (!sessionId || !/^[A-Za-z0-9_-]{40,64}$/.test(sessionId)) {
        sessionId = randomBytes(32).toString("base64url");
        const attributes = [
            `${COOKIE_NAME}=${encodeURIComponent(sessionId)}`,
            "Path=/api/ai",
            `Max-Age=${SESSION_TTL_SECONDS}`,
            "HttpOnly"
        ];
        if (process.env.NODE_ENV === "production") {
            // The Vercel frontend and Render API are cross-site in production.
            // Lax cookies are omitted from credentialed cross-site fetch requests.
            attributes.push("SameSite=None", "Secure");
        } else {
            attributes.push("SameSite=Lax");
        }
        res.append("Set-Cookie", attributes.join("; "));
    }

    req.aiGuestSessionHash = hashSession(sessionId);
    return next();
};

module.exports = { aiGuestSessionMiddleware, COOKIE_NAME, SESSION_TTL_SECONDS, hashSession };

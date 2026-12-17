const nodemailer = require("nodemailer");
const { getEmailConfig, getSmtpConfig } = require("../config/env");

class EmailServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "EmailServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const buildOtpEmailContent = ({ code, purpose, expiresInMinutes = 5 }) => {
    const isReset = purpose === "RESET_PASSWORD";
    const subject = isReset
        ? "[Bloomify] Mã OTP đặt lại mật khẩu"
        : "[Bloomify] Mã OTP xác minh đăng ký tài khoản";
    const actionLabel = isReset
        ? "đặt lại mật khẩu tài khoản Bloomify"
        : "xác minh email đăng ký tài khoản Bloomify";

    const text = [
        "Xin chào,",
        "",
        `Mã xác thực OTP của bạn để ${actionLabel} là: ${code}`,
        `Mã có hiệu lực trong ${expiresInMinutes} phút.`,
        "",
        "Vui lòng không chia sẻ mã này cho bất kỳ ai. Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.",
        "",
        "Trân trọng,",
        "Bloomify"
    ].join("\n");

    const html = `
        <div style="font-family: Arial, sans-serif; color: #171614; line-height: 1.6; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #E5E2DD;">
            <h2 style="margin: 0 0 12px; font-weight: 500; font-size: 20px;">Bloomify</h2>
            <p style="margin: 0 0 16px;">Xin chào,</p>
            <p style="margin: 0 0 16px;">Mã xác thực OTP của bạn để ${actionLabel} là:</p>
            <p style="margin: 0 0 16px; font-size: 28px; font-weight: 600; letter-spacing: 6px; color: #171614;">${code}</p>
            <p style="margin: 0 0 16px; color: #45423F;">Mã có hiệu lực trong <strong>${expiresInMinutes} phút</strong>.</p>
            <p style="margin: 0; font-size: 13px; color: #817C76;">Vui lòng không chia sẻ mã này cho bất kỳ ai. Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
        </div>
    `.trim();

    return { subject, text, html };
};

const createSmtpTransporter = (smtpConfig) =>
    nodemailer.createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        auth: {
            user: smtpConfig.user,
            pass: smtpConfig.pass
        }
    });

const sendWithGoogleAppsScript = async (
    { url, secret, to, subject, text, html },
    deps
) => {
    const fetchFn = deps.fetch || fetch;
    const response = await fetchFn(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, to, subject, text, html }),
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
        throw new EmailServiceError(
            502,
            `EMAIL_PROVIDER_HTTP_${response.status}`,
            "Email provider rejected the send request."
        );
    }
    let result;
    try {
        result = await response.json();
    } catch {
        throw new EmailServiceError(
            502,
            "EMAIL_PROVIDER_INVALID_RESPONSE",
            "Email provider returned an invalid response."
        );
    }
    if (result?.ok !== true) {
        throw new EmailServiceError(
            502,
            "EMAIL_PROVIDER_SEND_FAILED",
            "Email provider rejected the send request."
        );
    }
};

const sendOtpEmail = async (
    { to, code, purpose, expiresInMinutes = 5 },
    deps = {}
) => {
    const emailConfig = deps.getEmailConfig
        ? deps.getEmailConfig()
        : getEmailConfig();
    const provider = (deps.provider || emailConfig.provider || "smtp")
        .trim()
        .toLowerCase();
    const smtpConfig = deps.getConfig ? deps.getConfig() : getSmtpConfig();
    const googleAppsScriptUrl = emailConfig.googleAppsScriptUrl || "";
    const googleAppsScriptSecret = emailConfig.googleAppsScriptSecret || "";

    if (!["smtp", "google_apps_script"].includes(provider)) {
        throw new EmailServiceError(
            500,
            "EMAIL_PROVIDER_UNSUPPORTED",
            "EMAIL_PROVIDER must be smtp or google_apps_script."
        );
    }
    if (
        (provider === "smtp" &&
            !deps.transporter &&
            (!smtpConfig.host || !smtpConfig.user || !smtpConfig.pass)) ||
        (provider === "google_apps_script" &&
            (!googleAppsScriptUrl || !googleAppsScriptSecret))
    ) {
        console.error("Email service configuration error", { provider });
        throw new EmailServiceError(
            500,
            "EMAIL_CONFIGURATION_ERROR",
            "Email service is temporarily unavailable."
        );
    }

    const { subject, text, html } = buildOtpEmailContent({
        code,
        purpose,
        expiresInMinutes
    });
    try {
        if (provider === "smtp") {
            const transporter = deps.transporter || createSmtpTransporter(smtpConfig);
            await transporter.sendMail({
                from: smtpConfig.from || smtpConfig.user,
                to,
                subject,
                text,
                html
            });
        } else {
            await sendWithGoogleAppsScript(
                {
                    url: googleAppsScriptUrl,
                    secret: googleAppsScriptSecret,
                    to,
                    subject,
                    text,
                    html
                },
                deps
            );
        }
    } catch (error) {
        console.error("Failed to send OTP email", {
            provider,
            statusCode: error?.statusCode || null,
            providerCode: error?.code || "UNKNOWN",
            command: error?.command || "UNKNOWN"
        });
        if (error instanceof EmailServiceError) {
            throw error;
        }
        throw new EmailServiceError(
            500,
            "INTERNAL_ERROR",
            "Email service is temporarily unavailable."
        );
    }
};

module.exports = {
    EmailServiceError,
    buildOtpEmailContent,
    sendOtpEmail
};

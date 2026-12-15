const nodemailer = require("nodemailer");
const { getSmtpConfig } = require("../config/env");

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

const sendOtpEmail = async (
    { to, code, purpose, expiresInMinutes = 5 },
    deps = {}
) => {
    const smtpConfig = deps.getConfig ? deps.getConfig() : getSmtpConfig();

    if (!deps.transporter && (!smtpConfig.host || !smtpConfig.user || !smtpConfig.pass)) {
        console.error(
            "Email service configuration error: SMTP_HOST, SMTP_USER, and SMTP_PASS must be configured."
        );
        throw new EmailServiceError(
            500,
            "INTERNAL_ERROR",
            "Không thể gửi email xác thực lúc này. Vui lòng thử lại sau."
        );
    }

    const transporter = deps.transporter || createSmtpTransporter(smtpConfig);
    const { subject, text, html } = buildOtpEmailContent({
        code,
        purpose,
        expiresInMinutes
    });

    try {
        await transporter.sendMail({
            from: smtpConfig.from || smtpConfig.user,
            to,
            subject,
            text,
            html
        });
    } catch (error) {
        console.error(
            "Failed to send OTP email:",
            error ? error.message : "Unknown SMTP error"
        );
        throw new EmailServiceError(
            500,
            "INTERNAL_ERROR",
            "Không thể gửi email xác thực lúc này. Vui lòng thử lại sau."
        );
    }
};

module.exports = {
    EmailServiceError,
    buildOtpEmailContent,
    sendOtpEmail
};

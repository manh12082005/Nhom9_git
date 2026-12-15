import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  resetPasswordWithOtp,
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
} from "../services/authService";
import "./ForgotPasswordPage.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function validateResetPasswords(values) {
  const errors = {};

  if (!values.newPassword) {
    errors.newPassword = "Vui lòng nhập mật khẩu mới";
  } else {
    const charLength = Array.from(values.newPassword).length;
    const byteLength = getUtf8ByteLength(values.newPassword);
    if (
      charLength < MIN_PASSWORD_CHARS ||
      charLength > MAX_PASSWORD_CHARS ||
      byteLength > MAX_PASSWORD_BYTES
    ) {
      errors.newPassword =
        "Mật khẩu phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8";
    }
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Vui lòng xác nhận mật khẩu mới";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp";
  }

  return errors;
}

export default function ForgotPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = location.state?.email || "";

  const [step, setStep] = useState(1);
  const [formValues, setFormValues] = useState({
    email: initialEmail,
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetToken, setResetToken] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValue =
      name === "otp" ? value.replace(/\D/g, "").slice(0, 6) : value;

    setFormValues((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (submitError) {
      setSubmitError("");
    }
  };

  const handleSendOtp = async (event) => {
    if (event) {
      event.preventDefault();
    }
    if (isSubmitting) {
      return;
    }

    const trimmedEmail = formValues.email.trim();
    if (!trimmedEmail) {
      setFieldErrors({ email: "Vui lòng nhập email" });
      setSubmitError("Vui lòng nhập địa chỉ email đã đăng ký.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFieldErrors({ email: "Email không đúng định dạng" });
      setSubmitError("Email không đúng định dạng.");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const normalizedEmail = trimmedEmail.toLowerCase();
      const data = await sendForgotPasswordOtp(normalizedEmail);
      setFormValues((prev) => ({ ...prev, email: normalizedEmail, otp: "" }));
      setResendCooldown(data?.resendCooldownSeconds || 60);
      setStatusMessage(
        data?.message || "Nếu email đã đăng ký, mã OTP đã được gửi."
      );
      setStep(2);
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setFieldErrors(responseData.errors);
      }
      if (typeof responseData?.retryAfterSeconds === "number") {
        setResendCooldown(responseData.retryAfterSeconds);
      }
      setSubmitError(
        responseData?.message ||
          "Không thể gửi mã OTP lúc này. Vui lòng thử lại sau."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedOtp = formValues.otp.trim();
    if (!OTP_REGEX.test(trimmedOtp)) {
      setFieldErrors({ otp: "Mã OTP phải gồm đúng 6 chữ số" });
      setSubmitError("Mã OTP phải gồm đúng 6 chữ số.");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const normalizedEmail = formValues.email.trim().toLowerCase();
      const data = await verifyForgotPasswordOtp({
        email: normalizedEmail,
        otp: trimmedOtp,
      });
      setResetToken(data?.resetToken || "");
      setStatusMessage(data?.message || "Xác minh mã OTP thành công.");
      setStep(3);
    } catch (error) {
      const responseData = error?.response?.data;
      setSubmitError(
        responseData?.message || "Mã OTP không hợp lệ. Vui lòng thử lại."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetToStep1 = () => {
    if (isSubmitting) {
      return;
    }
    setStep(1);
    setResetToken("");
    setFieldErrors({});
    setSubmitError("");
    setStatusMessage("");
    setFormValues((prev) => ({ ...prev, otp: "" }));
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateResetPasswords(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setSubmitError("Vui lòng kiểm tra lại mật khẩu mới.");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const normalizedEmail = formValues.email.trim().toLowerCase();
      const data = await resetPasswordWithOtp({
        email: normalizedEmail,
        resetToken,
        newPassword: formValues.newPassword,
      });

      navigate("/login", {
        state: {
          message:
            data?.message || "Đặt lại mật khẩu thành công. Vui lòng đăng nhập.",
          email: normalizedEmail,
        },
      });
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setFieldErrors(responseData.errors);
      }
      if (responseData?.error?.code === "INVALID_RESET_TOKEN") {
        setResetToken("");
        setStep(1);
      }
      setSubmitError(
        responseData?.message ||
          "Không thể đặt lại mật khẩu lúc này. Vui lòng thử lại sau."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="forgot-page">
      <div className="forgot-container">
        <header className="forgot-header">
          <Link to="/" className="forgot-brand">
            Bloomify
          </Link>
          <h1 className="forgot-title">Quên mật khẩu</h1>
          <p className="forgot-subtitle">
            Xác minh mã OTP qua email để đặt lại mật khẩu tài khoản Bloomify.
          </p>
        </header>

        <ol className="forgot-steps" aria-label="Tiến trình đặt lại mật khẩu">
          <li className={`forgot-step ${step === 1 ? "forgot-step--active" : step > 1 ? "forgot-step--done" : ""}`}>
            1. Email
          </li>
          <li className={`forgot-step ${step === 2 ? "forgot-step--active" : step > 2 ? "forgot-step--done" : ""}`}>
            2. Xác minh OTP
          </li>
          <li className={`forgot-step ${step === 3 ? "forgot-step--active" : ""}`}>
            3. Mật khẩu mới
          </li>
        </ol>

        {statusMessage && !submitError && (
          <div className="forgot-status" role="status">
            {statusMessage}
          </div>
        )}

        {submitError && (
          <div className="forgot-alert" role="alert">
            {submitError}
          </div>
        )}

        {step === 1 && (
          <form
            className="forgot-form"
            onSubmit={handleSendOtp}
            noValidate
            aria-busy={isSubmitting}
          >
            <div className="forgot-field">
              <label htmlFor="forgot-email" className="forgot-label">
                Email đã đăng ký
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tenban@gmail.com"
                className={`forgot-input ${
                  fieldErrors.email ? "forgot-input--error" : ""
                }`}
                value={formValues.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "forgot-email-error" : undefined
                }
                disabled={isSubmitting}
                required
              />
              {fieldErrors.email && (
                <p
                  id="forgot-email-error"
                  className="forgot-error"
                  role="status"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="forgot-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang gửi mã OTP..." : "Gửi mã OTP"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form
            className="forgot-form"
            onSubmit={handleVerifyOtp}
            noValidate
            aria-busy={isSubmitting}
          >
            <p className="forgot-step-info">
              Nhập mã OTP 6 chữ số nếu email{" "}
              <strong>{formValues.email}</strong> đã được đăng ký.
            </p>

            <div className="forgot-field">
              <label htmlFor="forgot-otp" className="forgot-label">
                Mã xác minh OTP
              </label>
              <input
                id="forgot-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                className={`forgot-input forgot-input--otp ${
                  fieldErrors.otp ? "forgot-input--error" : ""
                }`}
                value={formValues.otp}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.otp)}
                aria-describedby={
                  fieldErrors.otp ? "forgot-otp-error" : "forgot-otp-hint"
                }
                disabled={isSubmitting}
                required
              />
              <p id="forgot-otp-hint" className="forgot-hint">
                Mã có hiệu lực trong 5 phút.
              </p>
              {fieldErrors.otp && (
                <p
                  id="forgot-otp-error"
                  className="forgot-error"
                  role="status"
                >
                  {fieldErrors.otp}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="forgot-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang xác minh..." : "Xác minh mã"}
            </button>

            <div className="forgot-secondary-actions">
              <button
                type="button"
                className="forgot-secondary-btn"
                onClick={() => handleSendOtp()}
                disabled={isSubmitting || resendCooldown > 0}
              >
                {resendCooldown > 0
                  ? `Gửi lại mã (${resendCooldown}s)`
                  : "Gửi lại mã"}
              </button>
              <button
                type="button"
                className="forgot-secondary-btn"
                onClick={handleResetToStep1}
                disabled={isSubmitting}
              >
                Đổi email
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form
            className="forgot-form"
            onSubmit={handleResetPassword}
            noValidate
            aria-busy={isSubmitting}
          >
            <div className="forgot-verified-box">
              <span>Email đã xác minh: </span>
              <strong>{formValues.email}</strong>
            </div>

            <div className="forgot-field">
              <label htmlFor="forgot-newPassword" className="forgot-label">
                Mật khẩu mới
              </label>
              <input
                id="forgot-newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                className={`forgot-input ${
                  fieldErrors.newPassword ? "forgot-input--error" : ""
                }`}
                value={formValues.newPassword}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                aria-describedby="forgot-password-hint forgot-newPassword-error"
                disabled={isSubmitting}
                required
              />
              <p id="forgot-password-hint" className="forgot-hint">
                Từ 8 đến 64 ký tự và tối đa 72 byte UTF-8.
              </p>
              {fieldErrors.newPassword && (
                <p
                  id="forgot-newPassword-error"
                  className="forgot-error"
                  role="status"
                >
                  {fieldErrors.newPassword}
                </p>
              )}
            </div>

            <div className="forgot-field">
              <label htmlFor="forgot-confirmPassword" className="forgot-label">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="forgot-confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={`forgot-input ${
                  fieldErrors.confirmPassword ? "forgot-input--error" : ""
                }`}
                value={formValues.confirmPassword}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? "forgot-confirmPassword-error"
                    : undefined
                }
                disabled={isSubmitting}
                required
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="forgot-confirmPassword-error"
                  className="forgot-error"
                  role="status"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="forgot-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
            </button>
          </form>
        )}

        <footer className="forgot-footer">
          <span>Nhớ lại mật khẩu?</span>{" "}
          <Link to="/login" className="forgot-link">
            Quay lại đăng nhập
          </Link>
        </footer>
      </div>
    </main>
  );
}

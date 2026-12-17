import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import GoogleAuthSection from "../components/GoogleAuthSection";
import {
  registerCustomer,
  sendRegisterOtp,
  verifyRegisterOtp,
} from "../services/authService";
import "./RegisterPage.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;
const MIN_PHONE_CHARS = 8;
const MAX_PHONE_CHARS = 30;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function validateStep1Email(email) {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Vui lòng nhập email";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Email không đúng định dạng";
  }
  return "";
}

function validateStep2Otp(otp) {
  const trimmed = otp.trim();
  if (!OTP_REGEX.test(trimmed)) {
    return "Mã OTP phải gồm đúng 6 chữ số";
  }
  return "";
}

function validateStep3Profile(values) {
  const errors = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Vui lòng nhập họ tên";
  }

  const trimmedPhone = values.phone.trim();
  const phoneCharLength = Array.from(trimmedPhone).length;
  if (
    phoneCharLength > 0 &&
    (phoneCharLength < MIN_PHONE_CHARS || phoneCharLength > MAX_PHONE_CHARS)
  ) {
    errors.phone = "Số điện thoại phải có từ 8 đến 30 ký tự.";
  }

  if (!values.password) {
    errors.password = "Vui lòng nhập mật khẩu";
  } else {
    const charLength = Array.from(values.password).length;
    const byteLength = getUtf8ByteLength(values.password);
    if (
      charLength < MIN_PASSWORD_CHARS ||
      charLength > MAX_PASSWORD_CHARS ||
      byteLength > MAX_PASSWORD_BYTES
    ) {
      errors.password =
        "Mật khẩu phải từ 8 đến 64 ký tự và không vượt quá 72 byte UTF-8";
    }
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Vui lòng xác nhận mật khẩu";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp";
  }

  return errors;
}

export default function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = location.state?.email || "";
  const initialFullName = location.state?.fullName || "";
  const initialNotice = location.state?.message || "";

  const [step, setStep] = useState(1);
  const [formValues, setFormValues] = useState({
    email: initialEmail,
    otp: "",
    fullName: initialFullName,
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [verificationToken, setVerificationToken] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState(initialNotice);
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

    const emailError = validateStep1Email(formValues.email);
    if (emailError) {
      setFieldErrors({ email: emailError });
      setSubmitError("Vui lòng kiểm tra lại địa chỉ email.");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const normalizedEmail = formValues.email.trim().toLowerCase();
      const data = await sendRegisterOtp(normalizedEmail);
      setFormValues((prev) => ({ ...prev, email: normalizedEmail, otp: "" }));
      setResendCooldown(data?.resendCooldownSeconds || 60);
      setStatusMessage(
        data?.message || "Mã OTP đã được gửi đến email của bạn."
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
          (error?.code === "ECONNABORTED"
            ? "Máy chủ phản hồi quá lâu. Dịch vụ có thể đang khởi động; hãy thử gửi lại sau ít phút."
            : error?.request
              ? "Không kết nối được máy chủ để gửi OTP. Kiểm tra mạng rồi thử lại."
              : "Không thể gửi mã OTP lúc này. Vui lòng thử lại sau.")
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

    const otpError = validateStep2Otp(formValues.otp);
    if (otpError) {
      setFieldErrors({ otp: otpError });
      setSubmitError(otpError);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const normalizedEmail = formValues.email.trim().toLowerCase();
      const data = await verifyRegisterOtp({
        email: normalizedEmail,
        otp: formValues.otp.trim(),
      });
      setVerificationToken(data?.verificationToken || "");
      setStatusMessage(data?.message || "Xác minh email thành công.");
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
    setVerificationToken("");
    setFieldErrors({});
    setSubmitError("");
    setStatusMessage("");
    setFormValues((prev) => ({ ...prev, otp: "" }));
  };

  const handleCreateAccount = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateStep3Profile(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setSubmitError("Vui lòng kiểm tra lại các thông tin bên dưới.");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");

    try {
      const responseData = await registerCustomer({
        fullName: formValues.fullName.trim(),
        email: formValues.email.trim().toLowerCase(),
        phone: formValues.phone.trim(),
        password: formValues.password,
        verificationToken,
      });

      navigate("/login", {
        state: {
          message:
            responseData?.message || "Đăng ký thành công, vui lòng đăng nhập",
          email:
            responseData?.user?.email || formValues.email.trim().toLowerCase(),
        },
      });
    } catch (error) {
      const responseData = error?.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setFieldErrors(responseData.errors);
      }
      if (responseData?.error?.code === "OTP_VERIFICATION_REQUIRED") {
        setVerificationToken("");
        setStep(1);
      }
      setSubmitError(
        responseData?.message ||
          "Không thể hoàn tất đăng ký lúc này. Vui lòng thử lại sau."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuthenticated = () => {
    navigate("/", { replace: true });
  };

  return (
    <main className="register-page">
      <div className="register-container">
        <header className="register-header">
          <Link to="/" className="register-brand">
            Bloomify
          </Link>
          <h1 className="register-title">Tạo tài khoản</h1>
          <p className="register-subtitle">
            Xác minh email qua OTP để tạo tài khoản khách hàng Bloomify.
          </p>
        </header>

        <ol className="register-steps" aria-label="Tiến trình đăng ký">
          <li className={`register-step ${step === 1 ? "register-step--active" : step > 1 ? "register-step--done" : ""}`}>
            1. Email
          </li>
          <li className={`register-step ${step === 2 ? "register-step--active" : step > 2 ? "register-step--done" : ""}`}>
            2. Xác minh OTP
          </li>
          <li className={`register-step ${step === 3 ? "register-step--active" : ""}`}>
            3. Hoàn tất
          </li>
        </ol>

        {statusMessage && !submitError && (
          <div className="register-status" role="status">
            {statusMessage}
          </div>
        )}

        {submitError && (
          <div className="register-alert" role="alert">
            {submitError}
          </div>
        )}

        {step === 1 && (
          <form
            className="register-form"
            onSubmit={handleSendOtp}
            noValidate
            aria-busy={isSubmitting}
          >
            <div className="register-field">
              <label htmlFor="register-email" className="register-label">
                Email (khuyến khích dùng Gmail)
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tenban@gmail.com"
                className={`register-input ${
                  fieldErrors.email ? "register-input--error" : ""
                }`}
                value={formValues.email}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "register-email-error" : undefined
                }
                disabled={isSubmitting}
              />
              {fieldErrors.email && (
                <p
                  id="register-email-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang gửi mã OTP..." : "Gửi mã OTP"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form
            className="register-form"
            onSubmit={handleVerifyOtp}
            noValidate
            aria-busy={isSubmitting}
          >
            <p className="register-step-info">
              Nhập mã OTP 6 chữ số đã được gửi tới{" "}
              <strong>{formValues.email}</strong>.
            </p>

            <div className="register-field">
              <label htmlFor="register-otp" className="register-label">
                Mã xác minh OTP
              </label>
              <input
                id="register-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                className={`register-input register-input--otp ${
                  fieldErrors.otp ? "register-input--error" : ""
                }`}
                value={formValues.otp}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.otp)}
                aria-describedby={
                  fieldErrors.otp ? "register-otp-error" : "register-otp-hint"
                }
                disabled={isSubmitting}
              />
              <p id="register-otp-hint" className="register-hint">
                Mã có hiệu lực trong 5 phút.
              </p>
              {fieldErrors.otp && (
                <p
                  id="register-otp-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.otp}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang xác minh..." : "Xác minh mã"}
            </button>

            <div className="register-secondary-actions">
              <button
                type="button"
                className="register-secondary-btn"
                onClick={() => handleSendOtp()}
                disabled={isSubmitting || resendCooldown > 0}
              >
                {resendCooldown > 0
                  ? `Gửi lại mã (${resendCooldown}s)`
                  : "Gửi lại mã"}
              </button>
              <button
                type="button"
                className="register-secondary-btn"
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
            className="register-form"
            onSubmit={handleCreateAccount}
            noValidate
            aria-busy={isSubmitting}
          >
            <div className="register-verified-box">
              <span>Email đã xác minh: </span>
              <strong>{formValues.email}</strong>
            </div>

            <div className="register-field">
              <label htmlFor="register-fullName" className="register-label">
                Họ và tên
              </label>
              <input
                id="register-fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                className={`register-input ${
                  fieldErrors.fullName ? "register-input--error" : ""
                }`}
                value={formValues.fullName}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? "register-fullName-error" : undefined
                }
                disabled={isSubmitting}
              />
              {fieldErrors.fullName && (
                <p
                  id="register-fullName-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div className="register-field">
              <label htmlFor="register-phone" className="register-label">
                Số điện thoại (tùy chọn)
              </label>
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="Ví dụ: 0912345678"
                className={`register-input ${
                  fieldErrors.phone ? "register-input--error" : ""
                }`}
                value={formValues.phone}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={
                  fieldErrors.phone ? "register-phone-error" : undefined
                }
                disabled={isSubmitting}
              />
              {fieldErrors.phone && (
                <p
                  id="register-phone-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div className="register-field">
              <label htmlFor="register-password" className="register-label">
                Mật khẩu
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                className={`register-input ${
                  fieldErrors.password ? "register-input--error" : ""
                }`}
                value={formValues.password}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby="register-password-hint register-password-error"
                disabled={isSubmitting}
              />
              <p id="register-password-hint" className="register-hint">
                Từ 8 đến 64 ký tự và tối đa 72 byte UTF-8.
              </p>
              {fieldErrors.password && (
                <p
                  id="register-password-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="register-field">
              <label
                htmlFor="register-confirmPassword"
                className="register-label"
              >
                Xác nhận mật khẩu
              </label>
              <input
                id="register-confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={`register-input ${
                  fieldErrors.confirmPassword ? "register-input--error" : ""
                }`}
                value={formValues.confirmPassword}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? "register-confirmPassword-error"
                    : undefined
                }
                disabled={isSubmitting}
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="register-confirmPassword-error"
                  className="register-error"
                  role="status"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
            </button>
          </form>
        )}

        {step === 1 && (
          <GoogleAuthSection
            mode="register"
            onAuthenticated={handleGoogleAuthenticated}
          />
        )}

        <footer className="register-footer">
          <span>Đã có tài khoản?</span>{" "}
          <Link to="/login" className="register-link">
            Đăng nhập
          </Link>
        </footer>
      </div>
    </main>
  );
}

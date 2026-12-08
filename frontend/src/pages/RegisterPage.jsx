import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import GoogleAuthSection from "../components/GoogleAuthSection";
import { registerCustomer } from "../services/authService";
import "./RegisterPage.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_CHARS = 8;
const MAX_PASSWORD_CHARS = 64;
const MAX_PASSWORD_BYTES = 72;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function validateForm(values) {
  const errors = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Vui lòng nhập họ tên";
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = "Vui lòng nhập email";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Email không đúng định dạng";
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
  const navigate = useNavigate();
  const [formValues, setFormValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormValues((prev) => ({
      ...prev,
      [name]: value,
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

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateForm(formValues);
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
        email: formValues.email.trim(),
        password: formValues.password,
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
            Đăng ký tài khoản khách hàng để lưu giỏ hoa và theo dõi đơn hàng.
          </p>
        </header>

        <form
          className="register-form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
        >
          {submitError && (
            <div className="register-alert" role="alert">
              {submitError}
            </div>
          )}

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
              required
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
            <label htmlFor="register-email" className="register-label">
              Email
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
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
              required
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
              aria-describedby={
                fieldErrors.password
                  ? "register-password-hint register-password-error"
                  : "register-password-hint"
              }
              disabled={isSubmitting}
              required
            />
            <p id="register-password-hint" className="register-hint">
              Từ 8 đến 64 ký tự (tối đa 72 byte UTF-8).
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
              required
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
            {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
          </button>
        </form>

        <GoogleAuthSection onAuthenticated={handleGoogleAuthenticated} />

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

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import GoogleAuthSection from "../components/GoogleAuthSection";
import { useAuth } from "../context/AuthContext";
import { useAdminAuth } from "../context/AdminAuthContext";
import "./LoginPage.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginForm(values) {
  const errors = {};
  const trimmedEmail = values.email.trim();

  if (!trimmedEmail) {
    errors.email = "Vui lòng nhập email";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Email không đúng định dạng";
  }

  if (!values.password) {
    errors.password = "Vui lòng nhập mật khẩu";
  }

  return errors;
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login: loginCustomer, logout: logoutCustomer } = useAuth();
  const { login: loginAdmin, logout: logoutAdmin } = useAdminAuth();

  const initialMessage = location.state?.message || "";
  const initialEmail = location.state?.email || "";

  const [formValues, setFormValues] = useState({
    email: initialEmail,
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [statusMessage, setStatusMessage] = useState(initialMessage);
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

    const validationErrors = validateLoginForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setSubmitError("Vui lòng kiểm tra lại thông tin đăng nhập.");
      setStatusMessage("");
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError("");
    setStatusMessage("");

    try {
      const credentials = {
        email: formValues.email.trim(),
        password: formValues.password,
      };

      await logoutCustomer();
      logoutAdmin();
      const adminResponse = await loginAdmin(credentials);
      const role = adminResponse?.data?.user?.role;
      let responseData;

      if (role === "ADMIN") {
        responseData = adminResponse.data;
      } else if (role === "CUSTOMER") {
        responseData = await loginCustomer(credentials);
      } else {
        throw new Error("Tài khoản không có quyền truy cập.");
      }

      const signedInRole = role || responseData?.user?.role;
      const requestedPath = location.state?.from;
      let targetPath = "/";

      if (signedInRole === "ADMIN") {
        targetPath =
          typeof requestedPath === "string" &&
          requestedPath.startsWith("/admin")
            ? requestedPath
            : "/admin";
      } else if (
        typeof requestedPath === "string" &&
        requestedPath !== "/login" &&
        requestedPath !== "/register" &&
        !requestedPath.startsWith("/admin")
      ) {
        targetPath = requestedPath;
      }

      navigate(targetPath, { replace: true });
    } catch (error) {
      const responseData = error?.response?.data;

      if (responseData?.errors && typeof responseData.errors === "object") {
        setFieldErrors(responseData.errors);
      }

      setSubmitError(
        responseData?.error?.message || responseData?.message || error?.message ||
          "Không thể đăng nhập lúc này. Vui lòng thử lại sau."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuthenticated = () => {
    logoutAdmin();
    const requestedPath = location.state?.from;
    const targetPath =
      typeof requestedPath === "string" &&
      requestedPath !== "/login" &&
      requestedPath !== "/register" &&
      !requestedPath.startsWith("/admin")
        ? requestedPath
        : "/";

    navigate(targetPath, { replace: true });
  };

  const handleGoogleAccountNotFound = ({ email, fullName, message }) => {
    navigate("/register", {
      state: {
        email,
        fullName,
        message:
          message || "Email này chưa có tài khoản. Vui lòng hoàn tất đăng ký.",
      },
    });
  };

  return (
    <main className="login-page">
      <div className="login-container">
        <header className="login-header">
          <Link to="/" className="login-brand">
            Bloomify
          </Link>
          <h1 className="login-title">Đăng nhập</h1>
          <p className="login-subtitle">
            Đăng nhập bằng tài khoản Bloomify. Hệ thống sẽ đưa bạn đến khu vực phù hợp với quyền truy cập.
          </p>
        </header>

        <form
          className="login-form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
        >
          {statusMessage && (
            <div className="login-status" role="status">
              {statusMessage}
            </div>
          )}

          {submitError && (
            <div className="login-alert" role="alert">
              {submitError}
            </div>
          )}

          <div className="login-field">
            <label htmlFor="login-email" className="login-label">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`login-input ${
                fieldErrors.email ? "login-input--error" : ""
              }`}
              value={formValues.email}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "login-email-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.email && (
              <p id="login-email-error" className="login-error" role="status">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="login-password" className="login-label">
              Mật khẩu
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={`login-input ${
                fieldErrors.password ? "login-input--error" : ""
              }`}
              value={formValues.password}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
              disabled={isSubmitting}
              required
            />
            {fieldErrors.password && (
              <p
                id="login-password-error"
                className="login-error"
                role="status"
              >
                {fieldErrors.password}
              </p>
            )}
            <div className="login-forgot-row">
              <Link
                to="/forgot-password"
                state={
                  formValues.email.trim()
                    ? { email: formValues.email.trim() }
                    : undefined
                }
                className="login-forgot-link"
              >
                Quên mật khẩu?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            className="login-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <GoogleAuthSection
          mode="login"
          onAuthenticated={handleGoogleAuthenticated}
          onAccountNotFound={handleGoogleAccountNotFound}
        />

        <footer className="login-footer">
          <span>Chưa có tài khoản?</span>{" "}
          <Link to="/register" className="login-link">
            Đăng ký
          </Link>
        </footer>
      </div>
    </main>
  );
}

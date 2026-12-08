import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import "./GoogleAuthSection.css";

const DEFAULT_GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
).trim();

export default function GoogleAuthSection({
  onAuthenticated,
  googleClientId = DEFAULT_GOOGLE_CLIENT_ID,
  renderGoogleButton,
}) {
  const { loginWithGoogle } = useAuth();
  const [pendingCredential, setPendingCredential] = useState("");
  const [linkPassword, setLinkPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      setPendingCredential("");
      setLinkPassword("");
    };
  }, []);

  if (!googleClientId) {
    return null;
  }

  const clearLinkingState = () => {
    setPendingCredential("");
    setLinkPassword("");
  };

  const handleGoogleResponse = async (credentialResponse) => {
    if (isSubmitting) {
      return;
    }

    const credential = credentialResponse?.credential;
    if (!credential) {
      setErrorMessage("Không nhận được xác thực từ Google. Vui lòng thử lại.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const responseData = await loginWithGoogle({ credential });
      clearLinkingState();
      if (onAuthenticated) {
        onAuthenticated(responseData);
      }
    } catch (error) {
      const responseData = error?.response?.data;
      const errorCode = responseData?.error?.code;

      if (error?.response?.status === 409 && errorCode === "ACCOUNT_LINK_REQUIRED") {
        setPendingCredential(credential);
        setLinkPassword("");
        setErrorMessage("");
      } else {
        clearLinkingState();
        setErrorMessage(
          responseData?.message ||
            "Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại sau."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    if (isSubmitting) {
      return;
    }

    clearLinkingState();
    setErrorMessage(
      "Đăng nhập Google đã bị hủy hoặc gặp sự cố. Vui lòng thử lại."
    );
  };

  const handleLinkSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting || !pendingCredential) {
      return;
    }

    if (!linkPassword) {
      setErrorMessage("Vui lòng nhập mật khẩu hiện tại để liên kết.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const responseData = await loginWithGoogle({
        credential: pendingCredential,
        password: linkPassword,
      });
      clearLinkingState();
      if (onAuthenticated) {
        onAuthenticated(responseData);
      }
    } catch (error) {
      const responseData = error?.response?.data;
      setErrorMessage(
        responseData?.message ||
          "Không thể liên kết tài khoản lúc này. Vui lòng thử lại sau."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelLink = () => {
    if (isSubmitting) {
      return;
    }

    clearLinkingState();
    setErrorMessage("");
  };

  return (
    <section className="google-auth-section" aria-label="Xác thực bằng Google">
      <div className="google-auth-divider" role="separator">
        <span>hoặc</span>
      </div>

      {errorMessage && (
        <div className="google-auth-alert" role="alert">
          {errorMessage}
        </div>
      )}

      {isSubmitting && (
        <p className="google-auth-status" role="status">
          Đang xác thực với Google...
        </p>
      )}

      {pendingCredential ? (
        <form
          className="google-link-form"
          onSubmit={handleLinkSubmit}
          noValidate
          aria-busy={isSubmitting}
        >
          <p className="google-link-notice">
            Email này đã có tài khoản. Nhập mật khẩu hiện tại để liên kết với Google.
          </p>

          <div className="google-link-field">
            <label htmlFor="google-link-password" className="google-link-label">
              Mật khẩu hiện tại
            </label>
            <input
              id="google-link-password"
              name="linkPassword"
              type="password"
              autoComplete="current-password"
              className="google-link-input"
              value={linkPassword}
              onChange={(event) => {
                setLinkPassword(event.target.value);
                if (errorMessage) {
                  setErrorMessage("");
                }
              }}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="google-link-actions">
            <button
              type="submit"
              className="google-link-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang liên kết..." : "Xác nhận liên kết"}
            </button>
            <button
              type="button"
              className="google-link-cancel"
              onClick={handleCancelLink}
              disabled={isSubmitting}
            >
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <div className="google-auth-button-wrap">
          {renderGoogleButton ? (
            renderGoogleButton({
              onSuccess: handleGoogleResponse,
              onError: handleGoogleError,
              isSubmitting,
            })
          ) : (
            <GoogleLogin
              onSuccess={handleGoogleResponse}
              onError={handleGoogleError}
              theme="outline"
              size="large"
              text="continue_with"
              locale="vi"
            />
          )}
        </div>
      )}
    </section>
  );
}

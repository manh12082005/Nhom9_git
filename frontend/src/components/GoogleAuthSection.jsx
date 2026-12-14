import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import "./GoogleAuthSection.css";

const DEFAULT_GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
).trim();

export default function GoogleAuthSection({
  onAuthenticated,
  onAccountNotFound,
  mode = "login",
  googleClientId = DEFAULT_GOOGLE_CLIENT_ID,
  renderGoogleButton,
}) {
  const { loginWithGoogle } = useAuth();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!googleClientId) {
    return null;
  }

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
      const responseData = await loginWithGoogle({ credential, mode });
      if (onAuthenticated) {
        onAuthenticated(responseData);
      }
    } catch (error) {
      const responseData = error?.response?.data;
      const errorCode = responseData?.error?.code;

      if (
        error?.response?.status === 404 &&
        errorCode === "ACCOUNT_NOT_FOUND" &&
        onAccountNotFound
      ) {
        onAccountNotFound({
          email: responseData?.email || "",
          fullName: responseData?.fullName || "",
          message:
            responseData?.message ||
            "Email này chưa có tài khoản. Vui lòng hoàn tất đăng ký.",
        });
      } else {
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

    setErrorMessage(
      "Đăng nhập Google đã bị hủy hoặc gặp sự cố. Vui lòng thử lại."
    );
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
    </section>
  );
}

import { useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { AuthProvider } from "./context/AuthProvider";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

function SessionOverviewPage({ areaTitle }) {
  const navigate = useNavigate();
  const { user, isLoadingSession, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-container">
        <header className="login-header">
          <Link to="/" className="login-brand">
            Bloomify
          </Link>
          <h1 className="login-title">{areaTitle}</h1>
          <p className="login-subtitle">
            {isLoadingSession
              ? "Đang kiểm tra phiên đăng nhập..."
              : user
                ? `Xin chào ${user.fullName} (${user.role}).`
                : "Bạn chưa đăng nhập."}
          </p>
        </header>

        {!isLoadingSession && user ? (
          <div className="login-form">
            <div className="login-status" role="status">
              Email: {user.email} — Vai trò: {user.role}
            </div>
            <button
              type="button"
              className="login-submit"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
            </button>
          </div>
        ) : null}

        {!isLoadingSession ? (
          <footer className="login-footer">
            {!user ? (
              <>
                <Link to="/login" className="login-link">
                  Đăng nhập
                </Link>{" "}
                ·{" "}
                <Link to="/register" className="login-link">
                  Đăng ký
                </Link>
              </>
            ) : user.role === "ADMIN" ? (
              <>
                <Link to="/" className="login-link">
                  Trang chủ
                </Link>{" "}
                ·{" "}
                <Link to="/admin" className="login-link">
                  Khu vực Quản trị
                </Link>
              </>
            ) : (
              <>
                <Link to="/" className="login-link">
                  Trang chủ
                </Link>{" "}
                ·{" "}
                <Link to="/account" className="login-link">
                  Tài khoản
                </Link>
              </>
            )}
          </footer>
        ) : null}
      </div>
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={<SessionOverviewPage areaTitle="Trang chủ Bloomify" />}
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <SessionOverviewPage areaTitle="Tài khoản khách hàng" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <SessionOverviewPage areaTitle="Khu vực Quản trị" />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

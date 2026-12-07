import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ForbiddenPage from "../pages/ForbiddenPage";

export default function ProtectedRoute({ allowedRoles, children }) {
  const location = useLocation();
  const { user, isLoadingSession } = useAuth();

  if (isLoadingSession) {
    return (
      <main className="login-page">
        <div className="login-container">
          <p className="login-subtitle" role="status">
            Đang kiểm tra phiên đăng nhập...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return <ForbiddenPage />;
  }

  return children;
}

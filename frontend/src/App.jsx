import { GoogleOAuthProvider } from "@react-oauth/google";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import "./App.css";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { useAdminAuth } from "./context/AdminAuthContext";
import { AdminAuthProvider } from "./context/AdminAuthProvider";
import { AuthProvider } from "./context/AuthProvider";
import { CartProvider } from "./context/CartProvider";
import AdminRoute from "./components/admin/AdminRoute";
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import CategoryManagementPage from "./pages/admin/CategoryManagementPage";
import ProductManagementPage from "./pages/admin/ProductManagementPage";
import CustomerManagementPage from "./pages/admin/CustomerManagementPage";
import OrderManagementPage from "./pages/admin/OrderManagementPage";
import { useCart } from "./context/CartContext";
import AccountProfilePage from "./pages/AccountProfilePage";
import CatalogPage from "./pages/CatalogPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ForbiddenPage from "./pages/ForbiddenPage";
import LoginPage from "./pages/LoginPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import OrderHistoryPage from "./pages/OrderHistoryPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import RegisterPage from "./pages/RegisterPage";

function CatalogLayout() {
  const { user: customerUser } = useAuth();
  const { user: adminUser } = useAdminAuth();
  const user = adminUser || customerUser;
  const { cart } = useCart();
  const accountPath =
    user?.role === "ADMIN" ? "/admin" : user ? "/account" : "/login";
  const accountLabel =
    user?.role === "ADMIN"
      ? "Khu vực quản trị"
      : user
        ? "Tài khoản"
        : "Đăng nhập";

  return (
    <>
      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Bloomify trang chủ">
          Bloomify
        </Link>
        <nav className="site-header-actions" aria-label="Tài khoản và giỏ hàng">
          <Link
            className="site-header-action"
            to={accountPath}
            aria-label={accountLabel}
            title={accountLabel}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21c.5-4 3-6 7-6s6.5 2 7 6" />
            </svg>
          </Link>
          <Link
            className="site-header-action cart-header-action"
            to="/cart"
            aria-label={
              cart.totalQuantity > 0
                ? `Giỏ hàng, ${cart.totalQuantity} sản phẩm`
                : "Giỏ hàng"
            }
            title="Giỏ hàng"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
            </svg>
            {cart.totalQuantity > 0 ? (
              <span className="cart-count" aria-hidden="true">
                {cart.totalQuantity}
              </span>
            ) : null}
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {cart.totalQuantity > 0
                ? `Giỏ hàng có ${cart.totalQuantity} sản phẩm`
                : ""}
            </span>
          </Link>
        </nav>
      </header>
      <Outlet />
    </>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Navigate to="/login" replace />} />
      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="categories" element={<CategoryManagementPage />} />
        <Route path="products" element={<ProductManagementPage />} />
        <Route path="customers" element={<CustomerManagementPage />} />
        <Route path="orders" element={<OrderManagementPage />} />
      </Route>
      <Route element={<CatalogLayout />}>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route
          path="/cart"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <CartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <OrderHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <OrderDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <AccountProfilePage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forbidden" element={<ForbiddenPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export function App() {
  const appContent = (
    <AuthProvider>
      <CartProvider>
        <AdminAuthProvider>
          <AppRoutes />
        </AdminAuthProvider>
      </CartProvider>
    </AuthProvider>
  );

  return GOOGLE_CLIENT_ID ? (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {appContent}
    </GoogleOAuthProvider>
  ) : (
    appContent
  );
}

export default App;

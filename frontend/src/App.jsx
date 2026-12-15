import { useEffect, useRef, useState } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import "./App.css";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import { useAdminAuth } from "./context/AdminAuthContext";
import { AdminAuthProvider } from "./context/AdminAuthProvider";
import { AuthProvider } from "./context/AuthProvider";
import { CartProvider } from "./context/CartProvider";
import AdminRoute from "./components/admin/AdminRoute";
import ChatWidget from "./components/ai/ChatWidget";
import { isChatWidgetVisible } from "./components/ai/chatWidgetVisibility";
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import CategoryManagementPage from "./pages/admin/CategoryManagementPage";
import ProductManagementPage from "./pages/admin/ProductManagementPage";
import CustomerManagementPage from "./pages/admin/CustomerManagementPage";
import OrderManagementPage from "./pages/admin/OrderManagementPage";
import CustomRequestManagementPage from "./pages/admin/CustomRequestManagementPage";
import AdminCustomRequestDetailPage from "./pages/admin/AdminCustomRequestDetailPage";
import RevenueReportPage from "./pages/admin/RevenueReportPage";
import { useCart } from "./context/CartContext";
import AccountProfilePage from "./pages/AccountProfilePage";
import CatalogPage from "./pages/CatalogPage";
import HomePage from "./pages/HomePage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ForbiddenPage from "./pages/ForbiddenPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import LoginPage from "./pages/LoginPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import OrderHistoryPage from "./pages/OrderHistoryPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import RegisterPage from "./pages/RegisterPage";
import CustomFlowerOrderPage from "./pages/CustomFlowerOrderPage";
import MyCustomRequestsPage from "./pages/MyCustomRequestsPage";
import CustomRequestDetailPage from "./pages/CustomRequestDetailPage";

function CatalogLayout() {
  const location = useLocation();
  const { user: customerUser } = useAuth();
  const { user: adminUser } = useAdminAuth();
  const user = adminUser || customerUser;
  const { cart } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const accountPath =
    user?.role === "ADMIN" ? "/admin" : user ? "/account" : "/login";
  const accountLabel =
    user?.role === "ADMIN"
      ? "Khu vực quản trị"
      : user
        ? "Tài khoản"
        : "Đăng nhập";
  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  };
  const handleNavigation = () => {
    if (isMobileMenuOpen) closeMobileMenu();
  };

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    menuRef.current?.querySelector("button, a")?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <>
      <header className="site-header">
        <div className="site-header-main">
          <button
            ref={menuButtonRef}
            className="site-menu-toggle"
            type="button"
            aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="site-navigation"
            onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
          >
            <span aria-hidden="true">{isMobileMenuOpen ? "×" : "☰"}</span>
          </button>
          <Link className="wordmark" to="/" aria-label="Bloomify trang chủ">
            Bloomify
          </Link>
          <nav
            className="site-header-actions"
            aria-label="Tìm kiếm, tài khoản và giỏ hàng"
          >
            <Link
              className="site-header-action"
              to="/products"
              aria-label="Tìm kiếm hoa"
              title="Tìm kiếm hoa"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </Link>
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
        </div>
        {isMobileMenuOpen && (
          <button
            className="site-nav-backdrop"
            type="button"
            aria-label="Đóng menu điều hướng"
            onClick={closeMobileMenu}
          />
        )}
        <nav
          ref={menuRef}
          className={`site-nav${isMobileMenuOpen ? " is-open" : ""}`}
          id="site-navigation"
          aria-label="Điều hướng chính"
        >
          {isMobileMenuOpen && (
            <button
              className="site-nav-close"
              type="button"
              onClick={closeMobileMenu}
            >
              Đóng menu
            </button>
          )}
          <NavLink to="/" end onClick={handleNavigation}>
            Trang chủ
          </NavLink>
          <NavLink to="/products" onClick={handleNavigation}>
            Hoa tươi
          </NavLink>
          <NavLink to="/custom-flower-order" onClick={handleNavigation}>
            Đặt hoa theo yêu cầu
          </NavLink>
          <NavLink to="/orders" onClick={handleNavigation}>
            Theo dõi đơn hàng
          </NavLink>
        </nav>
      </header>
      <Outlet />
      {isChatWidgetVisible(location.pathname) ? <ChatWidget /> : null}
    </>
  );
}

function HomeRoute() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const hasLegacyCatalogQuery = ["q", "categoryId", "sort", "page"]
    .some((key) => params.has(key));

  if (hasLegacyCatalogQuery) {
    return (
      <Navigate
        to={{ pathname: "/products", search: location.search, hash: location.hash }}
        replace
      />
    );
  }

  return <HomePage />;
}

function CatalogRoutePage() {
  const location = useLocation();
  return <CatalogPage key={location.search} />;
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
        <Route path="revenue" element={<RevenueReportPage />} />
        <Route path="custom-flower-requests" element={<CustomRequestManagementPage />} />
        <Route path="custom-flower-requests/:id" element={<AdminCustomRequestDetailPage />} />
      </Route>
      <Route element={<CatalogLayout />}>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/products" element={<CatalogRoutePage />} />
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
        <Route
          path="/custom-flower-order"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <CustomFlowerOrderPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/custom-orders"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <MyCustomRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/custom-orders/:id"
          element={
            <ProtectedRoute allowedRoles={["CUSTOMER"]}>
              <CustomRequestDetailPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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

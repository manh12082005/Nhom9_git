import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'
import AdminIcon from './AdminIcon'

const navigation = [
  { to: '/admin', label: 'Tổng quan', icon: 'overview', end: true },
  { to: '/admin/categories', label: 'Danh mục', icon: 'categories' },
  { to: '/admin/products', label: 'Sản phẩm', icon: 'products' },
  { to: '/admin/customers', label: 'Khách hàng', icon: 'customers' },
  { to: '/admin/orders', label: 'Đơn hàng', icon: 'orders' },
  { to: '/admin/custom-flower-requests', label: 'Hoa đặt theo yêu cầu', icon: 'orders' },
]

export default function AdminLayout() {
  const { user, logout } = useAdminAuth()
  const [isNavigationOpen, setIsNavigationOpen] = useState(false)
  const location = useLocation()
  const currentPage = navigation.find((item) => item.end
    ? location.pathname === item.to
    : location.pathname.startsWith(item.to))

  return (
    <div className="admin-shell">
      <aside className={`admin-rail${isNavigationOpen ? ' admin-rail--open' : ''}`}>
        <div className="admin-brand-row">
          <NavLink className="admin-brand" to="/admin" aria-label="Bloomify, trang tổng quan">Bloomify</NavLink>
          <button className="icon-button admin-mobile-close" type="button" onClick={() => setIsNavigationOpen(false)} aria-label="Đóng điều hướng">
            <AdminIcon name="close" />
          </button>
        </div>
        <p className="admin-rail-label">Khu quản trị</p>
        <nav className="admin-nav" aria-label="Điều hướng quản trị">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setIsNavigationOpen(false)}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
            >
              <AdminIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-rail-bottom">
          <span className="admin-avatar" aria-hidden="true">{user?.fullName?.trim()?.charAt(0)?.toUpperCase() || 'A'}</span>
          <span className="admin-rail-user">{user?.fullName || 'Quản trị viên'}</span>
          <button className="icon-button rail-logout" type="button" onClick={logout} aria-label="Đăng xuất">
            <AdminIcon name="logout" />
          </button>
        </div>
      </aside>
      {isNavigationOpen && <button className="admin-mobile-backdrop" type="button" onClick={() => setIsNavigationOpen(false)} aria-label="Đóng điều hướng" />}
      <div className="admin-main-column">
        <header className="admin-topbar">
          <button className="icon-button admin-mobile-menu" type="button" onClick={() => setIsNavigationOpen(true)} aria-label="Mở điều hướng">
            <AdminIcon name="menu" />
          </button>
          <div className="admin-breadcrumb"><span>Bloomify</span><span aria-hidden="true">/</span><strong>{currentPage?.label || 'Quản trị'}</strong></div>
          <div className="admin-topbar-user">{user?.email}</div>
        </header>
        <main className="admin-main" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

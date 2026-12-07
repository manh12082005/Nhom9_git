import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import AdminRoute from './components/admin/AdminRoute'
import AdminLayout from './components/admin/AdminLayout'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import CategoryManagementPage from './pages/admin/CategoryManagementPage'
import ProductManagementPage from './pages/admin/ProductManagementPage'
import CustomerManagementPage from './pages/admin/CustomerManagementPage'
import OrderManagementPage from './pages/admin/OrderManagementPage'
import './App.css'

export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/admin/login" element={<AdminLoginPage />} />
    <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
      <Route index element={<AdminDashboardPage />} />
      <Route path="categories" element={<CategoryManagementPage />} />
      <Route path="products" element={<ProductManagementPage />} />
      <Route path="customers" element={<CustomerManagementPage />} />
      <Route path="orders" element={<OrderManagementPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes></AuthProvider></BrowserRouter>
}

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function AdminRoute({ children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/admin/login" replace state={{ from: location }} />
  if (user.role !== 'ADMIN') return <Navigate to="/admin/login" replace state={{ forbidden: true }} />
  return children ?? <Outlet />
}

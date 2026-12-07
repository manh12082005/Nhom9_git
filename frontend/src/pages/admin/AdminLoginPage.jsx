import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { getErrorMessage } from '../../utils/adminFormat'

export default function AdminLoginPage() {
  const { user, login } = useAdminAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const result = await login(form)
      if (result.data?.user?.role !== 'ADMIN') { setError('Tài khoản này không có quyền quản trị.'); return }
      navigate('/admin', { replace: true })
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  return <main className="login-page"><form className="login-panel" onSubmit={submit}>
    <a className="login-wordmark" href="/admin/login">Bloomify</a><p className="eyebrow">KHU VỰC QUẢN TRỊ</p>
    <h1>Đăng nhập</h1><p className="muted">Đăng nhập bằng tài khoản quản trị viên của bạn.</p>
    {error && <div className="notice notice--error" role="alert">{error}</div>}
    <label className="field"><span>Email</span><input autoComplete="username" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
    <label className="field"><span>Mật khẩu</span><input autoComplete="current-password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
    <button className="button button--primary button--wide" disabled={busy}>{busy ? 'Đang xác thực…' : 'Đăng nhập quản trị'}</button>
  </form></main>
}

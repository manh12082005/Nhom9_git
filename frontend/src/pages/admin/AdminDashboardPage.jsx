import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../services/dashboardService'
import { formatMoney, getErrorMessage } from '../../utils/adminFormat'
import { EmptyState, LoadingRows, Notice, PageHeader } from '../../components/admin/AdminPrimitives'
import './AdminDashboardPage.css'

export default function AdminDashboardPage() {
  const [data, setData] = useState(null); const [error, setError] = useState('')
  const load = useCallback(() => {
    setError('')
    getAdminDashboard().then((r) => setData(r.data)).catch((e) => setError(getErrorMessage(e)))
  }, [])
  useEffect(() => {
    let active = true
    getAdminDashboard()
      .then((r) => { if (active) { setError(''); setData(r.data) } })
      .catch((e) => { if (active) setError(getErrorMessage(e)) })
    return () => { active = false }
  }, [])
  return <>
    <PageHeader title="Bàn điều hành" description="Tình hình vận hành cửa hàng, cập nhật trực tiếp từ hệ thống." />
    {error && <Notice>{error} <button className="button button--small button--secondary" type="button" onClick={load}>Thử lại</button></Notice>}
    {!data && !error ? <LoadingRows rows={5} columns={3} /> : data ? <div className="dashboard-grid admin-dashboard">
      <section className="work-panel orders-panel"><div className="panel-heading"><div><p className="eyebrow">VẬN HÀNH</p><h2>Đơn hàng</h2></div><Link className="text-link" to="/admin/orders">Mở danh sách →</Link></div>
        <div className="order-queue">{[['PENDING','Chờ xác nhận'],['CONFIRMED','Đã xác nhận'],['SHIPPING','Đang giao'],['COMPLETED','Hoàn tất'],['CANCELLED','Đã hủy']].map(([key,label])=><div className="queue-row" key={key}><span className="queue-mark"/><span>{label}</span><strong>{data.orders?.[key] ?? 0}</strong></div>)}</div>
      </section>
      <section className="work-panel summary-panel"><div className="panel-heading"><div><p className="eyebrow">DANH MỤC</p><h2>Sản phẩm</h2></div><Link className="text-link" to="/admin/products">Quản lý →</Link></div><div className="metric-line"><span>Đang hiển thị</span><strong>{data.products?.AVAILABLE ?? 0}</strong></div><div className="metric-line"><span>Tạm ẩn</span><strong>{data.products?.UNAVAILABLE ?? 0}</strong></div></section>
      <section className="work-panel summary-panel"><div className="panel-heading"><div><p className="eyebrow">KHÁCH HÀNG</p><h2>Tài khoản</h2></div><Link className="text-link" to="/admin/customers">Quản lý →</Link></div><div className="metric-line"><span>Đang hoạt động</span><strong>{data.customers?.ACTIVE ?? 0}</strong></div><div className="metric-line"><span>Đã khóa</span><strong>{data.customers?.INACTIVE ?? 0}</strong></div></section>
      <section className="work-panel summary-panel custom-requests-panel" aria-labelledby="pending-custom-requests-title">
        <div className="panel-heading">
          <div><p className="eyebrow">YÊU CẦU RIÊNG</p><h2 id="pending-custom-requests-title">Yêu cầu đặt hoa</h2></div>
          <Link className="text-link" to="/admin/custom-flower-requests">Mở hàng đợi →</Link>
        </div>
        <div className="metric-line">
          <span>Chờ xử lý</span>
          <strong>{data.customFlowerRequests?.PENDING ?? '—'}</strong>
        </div>
        {data.customFlowerRequests?.PENDING == null && (
          <p className="form-hint" role="status">Không tải được số yêu cầu chờ xử lý.</p>
        )}
      </section>
      <section className="work-panel summary-panel revenue-panel" aria-labelledby="delivered-revenue-title">
        <div className="panel-heading">
          <div><p className="eyebrow">ĐƠN ĐÃ GIAO + YÊU CẦU HOÀN TẤT</p><h2 id="delivered-revenue-title">Doanh thu</h2></div>
          <Link className="text-link" to="/admin/revenue">Xem chi tiết →</Link>
        </div>
        <div className="metric-line">
          <span>Đơn hàng đã giao</span>
          <strong>{data.revenue?.deliveredOrders == null ? '—' : formatMoney(data.revenue.deliveredOrders)}</strong>
        </div>
        <div className="metric-line">
          <span>Hoa đặt theo yêu cầu (tạm tính)</span>
          <strong>{data.revenue?.completedCustomRequests == null ? '—' : formatMoney(data.revenue.completedCustomRequests)}</strong>
        </div>
        <div className="metric-line revenue-total">
          <span>Tổng doanh thu</span>
          <strong>{data.revenue?.total == null ? '—' : formatMoney(data.revenue.total)}</strong>
        </div>
        <p className="form-hint">
          {data.revenue?.total == null
            ? 'Không tải được đầy đủ thành phần doanh thu.'
            : 'Gồm đơn hàng COMPLETED và tổng tạm tính snapshot của yêu cầu hoa COMPLETED.'}
        </p>
      </section>
      <section className="dashboard-shortcuts"><p className="eyebrow">TRUY CẬP NHANH</p><div><Link to="/admin/categories">Danh mục <span>→</span></Link><Link to="/admin/products">Sản phẩm <span>→</span></Link><Link to="/admin/customers">Khách hàng <span>→</span></Link><Link to="/admin/orders">Đơn hàng <span>→</span></Link><Link to="/admin/custom-flower-requests">Yêu cầu đặt hoa <span>→</span></Link></div></section>
    </div> : <EmptyState title="Chưa có dữ liệu">Không thể tải dữ liệu điều hành.</EmptyState>}
  </>
}

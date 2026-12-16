import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOrders, getAdminOrder } from '../../services/orderService'
import { getAdminCustomFlowerRequests } from '../../services/customFlowerRequestService'
import { formatDate, formatMoney, getErrorMessage, getMeta, getRows } from '../../utils/adminFormat'
import { EmptyState, LoadingRows, Notice, PageHeader, Pagination, StatusLabel } from '../../components/admin/AdminPrimitives'

const PAGE_SIZE = 10

function customRequestTotal(request) {
  const subtotal = (request.items || []).reduce(
    (sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0),
    0,
  )
  return request.totalAmount ?? subtotal + Math.round(subtotal * 0.2)
}

export default function RevenueReportPage() {
  const [orders, setOrders] = useState([])
  const [orderMeta, setOrderMeta] = useState({})
  const [orderPage, setOrderPage] = useState(1)
  const [orderBusy, setOrderBusy] = useState(true)
  const [orderError, setOrderError] = useState('')
  const [requests, setRequests] = useState([])
  const [requestMeta, setRequestMeta] = useState({})
  const [requestPage, setRequestPage] = useState(1)
  const [requestBusy, setRequestBusy] = useState(true)
  const [requestError, setRequestError] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    let active = true
    getAdminOrders({ page: orderPage, limit: PAGE_SIZE, status: 'COMPLETED' })
      .then((response) => {
        if (!active) return
        setOrders(getRows(response))
        setOrderMeta(getMeta(response))
      })
      .catch((error) => { if (active) setOrderError(getErrorMessage(error)) })
      .finally(() => { if (active) setOrderBusy(false) })
    return () => { active = false }
  }, [orderPage])

  useEffect(() => {
    let active = true
    getAdminCustomFlowerRequests({ page: requestPage, limit: PAGE_SIZE, status: 'COMPLETED' })
      .then((response) => {
        if (!active) return
        setRequests(response.items)
        setRequestMeta(response.pagination || {})
      })
      .catch((error) => { if (active) setRequestError(getErrorMessage(error)) })
      .finally(() => { if (active) setRequestBusy(false) })
    return () => { active = false }
  }, [requestPage])

  const showOrder = async (order) => {
    setSelectedOrder(order)
    setDetailError('')
    try {
      const response = await getAdminOrder(order._id)
      setSelectedOrder(response.data)
    } catch (error) {
      setDetailError(getErrorMessage(error))
    }
  }

  return <>
    <PageHeader
      title="Chi tiết doanh thu"
      description="Danh sách đầy đủ các đơn hàng đã giao và yêu cầu hoa đã hoàn tất được tính vào doanh thu."
      actions={<Link className="button button--secondary" to="/admin">Về tổng quan</Link>}
    />

    <section className="work-panel revenue-report-section" aria-labelledby="revenue-orders-title">
      <div className="panel-heading">
        <div><p className="eyebrow">ĐƠN HÀNG ĐÃ GIAO</p><h2 id="revenue-orders-title">Đơn hàng</h2></div>
        <span className="result-count">{orderMeta.total ?? 0} đơn</span>
      </div>
      {orderError && <Notice>{orderError}</Notice>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Mã đơn / khách hàng</th><th>Ngày đặt</th><th>Tổng tiền</th><th>Trạng thái</th><th><span className="sr-only">Chi tiết</span></th></tr></thead>
          <tbody>
            {orderBusy ? <tr><td colSpan="5"><LoadingRows rows={3} columns={4} /></td></tr> : orders.map((order) => (
              <tr key={order._id}>
                <td><strong>#{order._id.slice(-8).toUpperCase()}</strong><small>{order.user?.fullName || 'Khách hàng'}</small></td>
                <td>{formatDate(order.createdAt)}</td>
                <td>{formatMoney(order.totalAmount)}</td>
                <td><StatusLabel status={order.status}>Đã giao</StatusLabel></td>
                <td><button className="button button--small button--secondary" type="button" onClick={() => showOrder(order)}>Xem chi tiết</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orderBusy && !orderError && !orders.length && <EmptyState title="Chưa có đơn hàng đã giao">Các đơn hàng hoàn tất sẽ xuất hiện tại đây.</EmptyState>}
      </div>
      <Pagination page={orderMeta.page || orderPage} totalPages={orderMeta.totalPages || 1} onChange={(page) => { setOrderBusy(true); setOrderError(''); setOrderPage(page) }} />
    </section>

    <section className="work-panel revenue-report-section" aria-labelledby="revenue-requests-title">
      <div className="panel-heading">
        <div><p className="eyebrow">YÊU CẦU HOA ĐÃ HOÀN TẤT</p><h2 id="revenue-requests-title">Hoa đặt theo yêu cầu</h2></div>
        <span className="result-count">{requestMeta.total ?? 0} yêu cầu</span>
      </div>
      {requestError && <Notice>{requestError}</Notice>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Mã yêu cầu / khách hàng</th><th>Ngày gửi</th><th>Số loại hoa</th><th>Tổng dự kiến (đã gồm phí thiết kế)</th><th>Trạng thái</th><th><span className="sr-only">Chi tiết</span></th></tr></thead>
          <tbody>
            {requestBusy ? <tr><td colSpan="6"><LoadingRows rows={3} columns={5} /></td></tr> : requests.map((request) => (
              <tr key={request.id}>
                <td><strong>{request.requestCode}</strong><small>{request.customer?.fullName || 'Khách hàng'}</small></td>
                <td>{formatDate(request.createdAt)}</td>
                <td>{request.items?.length || 0}</td>
                <td>{formatMoney(customRequestTotal(request))}</td>
                <td><StatusLabel status={request.status}>Đã giao</StatusLabel></td>
                <td><Link className="button button--small button--secondary" to={`/admin/custom-flower-requests/${request.id}`}>Xem chi tiết</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!requestBusy && !requestError && !requests.length && <EmptyState title="Chưa có yêu cầu hoa hoàn tất">Các yêu cầu đã giao sẽ xuất hiện tại đây.</EmptyState>}
      </div>
      <Pagination page={requestMeta.page || requestPage} totalPages={requestMeta.totalPages || 1} onChange={(page) => { setRequestBusy(true); setRequestError(''); setRequestPage(page) }} />
    </section>

    {selectedOrder && <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null) }}>
      <aside className="detail-drawer detail-drawer--wide" role="dialog" aria-modal="true" aria-labelledby="revenue-order-detail-title">
        <div className="panel-heading"><div><p className="eyebrow">CHI TIẾT ĐƠN ĐÃ GIAO</p><h2 id="revenue-order-detail-title">#{selectedOrder._id.slice(-8).toUpperCase()}</h2></div><button className="button button--quiet" type="button" onClick={() => setSelectedOrder(null)}>Đóng</button></div>
        {detailError && <Notice>{detailError}</Notice>}
        <StatusLabel status={selectedOrder.status}>Đã giao</StatusLabel>
        <div className="order-customer"><strong>{selectedOrder.user?.fullName || 'Khách hàng'}</strong><span>{selectedOrder.user?.email}</span><span>{selectedOrder.user?.phone}</span><span>{selectedOrder.shippingAddress}</span></div>
        <div className="detail-items">{(selectedOrder.items || []).map((item, index) => <div key={`${item.product || item.name}-${index}`}><span>{item.name} <small>× {item.quantity}</small></span><strong>{formatMoney(item.price * item.quantity)}</strong></div>)}</div>
        <div className="metric-line order-total"><span>Tổng cộng</span><strong>{formatMoney(selectedOrder.totalAmount)}</strong></div>
        <p className="form-hint">Đặt lúc {formatDate(selectedOrder.createdAt)}</p>
      </aside>
    </div>}
  </>
}

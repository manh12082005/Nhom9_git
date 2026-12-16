import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequestStatusBadge from '../components/custom-flower-order/RequestStatusBadge'
import ProductImage from '../components/ProductImage'
import CustomerOrderActions from '../components/CustomerOrderActions'
import { fetchOrder } from '../services/orderService'
import { getProductDetail } from '../services/productService'
import './CustomFlowerOrderPage.css'

const formatPrice = (price) => `${Number(price).toLocaleString('vi-VN')} đ`
const formatDate = (date) => new Date(date).toLocaleString('vi-VN')
const getErrorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể tải chi tiết đơn hàng. Vui lòng thử lại.'
)

const timeline = [
  ['PENDING', 'Đã đặt hàng'],
  ['CONFIRMED', 'Cửa hàng xác nhận'],
  ['SHIPPING', 'Đang giao'],
  ['COMPLETED', 'Đã hoàn thành'],
]

export default function OrderDetailPage() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loadState, setLoadState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [retry, setRetry] = useState(0)
  const [loadedId, setLoadedId] = useState(null)

  useEffect(() => {
    let active = true
    const loadOrder = async () => {
      try {
        const result = await fetchOrder(id)
        const items = await Promise.all((result.items || []).map(async (item) => {
          if (item.image || !item.productId) return item
          try {
            const product = await getProductDetail(item.productId)
            return { ...item, image: product.image || '' }
          } catch {
            return item
          }
        }))
        if (!active) return
        setOrder({ ...result, items })
        setLoadedId(id)
        setLoadState('loaded')
      } catch (error) {
        if (!active) return
        setErrorMessage(getErrorMessage(error))
        setLoadedId(id)
        setLoadState(error?.response?.status === 404 ? 'not-found' : 'error')
      }
    }
    loadOrder()
    return () => { active = false }
  }, [id, retry])

  const visibleLoadState = loadedId === id ? loadState : 'loading'
  if (visibleLoadState === 'loading') {
    return <main className="custom-flower-page"><p className="custom-flower-state" role="status">Đang tải chi tiết đơn hàng...</p></main>
  }
  if (visibleLoadState === 'error' || visibleLoadState === 'not-found') {
    return (
      <main className="custom-flower-page">
        <div className="custom-flower-state" role={visibleLoadState === 'error' ? 'alert' : undefined}>
          <h1>{visibleLoadState === 'not-found' ? 'Không tìm thấy đơn hàng' : 'Không thể tải đơn hàng'}</h1>
          <p>{errorMessage}</p>
          {visibleLoadState === 'error' && (
            <button type="button" onClick={() => {
              setLoadState('loading')
              setErrorMessage('')
              setRetry((value) => value + 1)
            }}>Thử tải lại</button>
          )}
          <Link to="/orders">Về danh sách đơn hàng</Link>
        </div>
      </main>
    )
  }

  const activeStep = timeline.findIndex(([status]) => status === order.status)

  return (
    <main className="custom-flower-page order-detail-page">
      <nav className="custom-request-detail-toolbar" aria-label="Điều hướng đơn hàng">
        <Link to="/orders">← Danh sách đơn hàng</Link>
      </nav>
      <header className="custom-flower-heading custom-request-detail-heading">
        <p className="custom-flower-eyebrow">Bloomify · Chi tiết đơn mua</p>
        <h1>#{order.id}</h1>
        <div className="custom-request-detail-meta">
          <RequestStatusBadge status={order.status} />
          <time dateTime={order.createdAt}>Đặt lúc {formatDate(order.createdAt)}</time>
        </div>
      </header>

      <article className="custom-request-detail order-detail-card">
        {order.status === 'CANCELLED' ? (
          <section className="custom-request-progress">
            <h2>Đơn hàng đã được hủy</h2>
            <p>Đơn hàng này đã được hủy.</p>
          </section>
        ) : (
          <section className="custom-request-progress" aria-label="Tiến độ đơn hàng">
            <h2>Tiến độ xử lý</h2>
            <ol className="order-status-steps">
              {timeline.map(([status, label], index) => (
                <li
                  className={index < activeStep ? 'is-complete' : index === activeStep ? 'is-current' : ''}
                  key={status}
                  aria-current={index === activeStep ? 'step' : undefined}
                >
                  <span aria-hidden="true">{index < activeStep ? '✓' : index + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="custom-request-progress">
          <h2>Sản phẩm</h2>
          <ul className="order-detail-items">
            {order.items.map((item, index) => (
              <li key={`${item.productId || item.name}-${index}`}>
                <ProductImage
                  className="order-detail-item-image"
                  src={item.image}
                  alt={`Hoa ${item.name}`}
                />
                <div>
                  <strong>{item.name}</strong>
                  <span>{formatPrice(item.price)} × {item.quantity}</span>
                </div>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <p className="custom-request-total">
            <span>Tổng tiền hàng</span>
            <strong>{formatPrice(order.totalAmount)}</strong>
          </p>
        </section>

        <section className="custom-request-progress">
          <h2>Thông tin giao hàng</h2>
          <dl className="custom-request-information">
            <div><dt>Người nhận</dt><dd>{order.recipientName || 'Chưa có thông tin'}</dd></div>
            <div><dt>Số điện thoại</dt><dd>{order.recipientPhone ? <a href={`tel:${order.recipientPhone}`}>{order.recipientPhone}</a> : 'Chưa có thông tin'}</dd></div>
            <div><dt>Địa chỉ</dt><dd>{order.shippingAddress || 'Chưa có thông tin'}</dd></div>
            <div><dt>Ngày muốn nhận hoa</dt><dd>{order.preferredDate ? new Date(order.preferredDate).toLocaleDateString('vi-VN', { timeZone: 'UTC' }) : 'Chưa chọn'}</dd></div>
          </dl>
        </section>

        <section className="custom-request-progress">
          <h2>Ghi chú cho cửa hàng</h2>
          <div className="order-customer-note">{order.customerNote || 'Không có ghi chú.'}</div>
        </section>
      </article>
      <CustomerOrderActions order={order} onOrderUpdated={setOrder} />
      <Link className="custom-flower-back-link" to="/orders">Trở về danh sách đơn hàng</Link>
    </main>
  )
}

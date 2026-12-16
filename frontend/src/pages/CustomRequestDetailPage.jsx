import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequestStatusBadge from '../components/custom-flower-order/RequestStatusBadge'
import CustomerRequestActions from '../components/custom-flower-order/CustomerRequestActions'
import { getMyCustomFlowerRequest } from '../services/customFlowerRequestService'
import { getProductImageUrl } from '../services/productService'
import './CustomFlowerOrderPage.css'

const formatMoney = (value) => `${Number(value).toLocaleString('vi-VN')} đ`
const formatDate = (date) => date ? new Date(date).toLocaleString('vi-VN') : 'Chưa chọn'
const getErrorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể tải chi tiết yêu cầu. Vui lòng thử lại.'
)

const timeline = [
  ['PENDING', 'Đã gửi yêu cầu'],
  ['CONFIRMED', 'Cửa hàng đã xác nhận'],
  ['PREPARING', 'Đang chuẩn bị bó hoa'],
  ['SHIPPING', 'Đang giao'],
  ['COMPLETED', 'Đã hoàn thành'],
]

export default function CustomRequestDetailPage() {
  const { id } = useParams()
  const [request, setRequest] = useState(null)
  const [loadState, setLoadState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [retry, setRetry] = useState(0)
  const [loadedId, setLoadedId] = useState(null)

  useEffect(() => {
    let active = true
    getMyCustomFlowerRequest(id)
      .then((result) => {
        if (!active) return
        setRequest(result)
        setLoadedId(id)
        setLoadState('loaded')
      })
      .catch((error) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error))
        setLoadedId(id)
        setLoadState(error?.response?.status === 404 ? 'not-found' : 'error')
      })
    return () => {
      active = false
    }
  }, [id, retry])

  const visibleLoadState = loadedId === id ? loadState : 'loading'

  if (visibleLoadState === 'loading') {
    return <main className="custom-flower-page"><p className="custom-flower-state" role="status">Đang tải chi tiết yêu cầu...</p></main>
  }
  if (visibleLoadState === 'error' || visibleLoadState === 'not-found') {
    return (
      <main className="custom-flower-page">
        <div className="custom-flower-state" role={visibleLoadState === 'error' ? 'alert' : undefined}>
          <h1>{visibleLoadState === 'not-found' ? 'Không tìm thấy yêu cầu' : 'Không thể tải yêu cầu'}</h1>
          <p>{errorMessage}</p>
          {visibleLoadState === 'error' && (
            <button type="button" onClick={() => {
              setLoadState('loading')
              setErrorMessage('')
              setRetry((value) => value + 1)
            }}>Thử tải lại</button>
          )}
          <Link to="/custom-orders">Về danh sách yêu cầu</Link>
        </div>
      </main>
    )
  }

  const totalQuantity = request.items.reduce((total, item) => total + item.quantity, 0)
  const calculatedSubtotal = request.items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  )
  const subtotal = request.subtotal ?? calculatedSubtotal
  const serviceFee = request.serviceFee ?? Math.round(subtotal * 0.2)
  const totalAmount = request.totalAmount ?? subtotal + serviceFee
  const activeStep = timeline.findIndex(([status]) => status === request.status)

  return (
    <main className="custom-flower-page">
      <nav className="custom-request-detail-toolbar" aria-label="Điều hướng yêu cầu">
        <Link to="/custom-orders">← Danh sách yêu cầu</Link>
      </nav>
      <header className="custom-flower-heading custom-request-detail-heading">
        <p className="custom-flower-eyebrow">Bloomify · Chi tiết yêu cầu</p>
        <h1>{request.requestCode}</h1>
        <div className="custom-request-detail-meta">
          <RequestStatusBadge status={request.status} />
          <time dateTime={request.createdAt}>Gửi lúc {formatDate(request.createdAt)}</time>
        </div>
      </header>

      <article className="custom-request-detail">
        {request.status === 'CANCELLED' ? (
          <section className="custom-request-progress">
            <h2>Yêu cầu đã được hủy</h2>
            <p>Yêu cầu này đã được hủy theo xác nhận của bạn.</p>
          </section>
        ) : request.status === 'REJECTED' ? (
          <section className="custom-request-progress">
            <h2>Yêu cầu đã bị từ chối</h2>
            <p>{request.rejectionReason}</p>
          </section>
        ) : (
          <section className="custom-request-progress" aria-label="Tiến độ yêu cầu">
            <h2>Tiến độ xử lý</h2>
            <ol>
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
          <h2>Thông tin người nhận</h2>
          <dl className="custom-request-information">
            <div><dt>Người nhận</dt><dd>{request.recipientName || 'Chưa cung cấp'}</dd></div>
            <div><dt>Số điện thoại</dt><dd>{request.recipientPhone ? <a href={`tel:${request.recipientPhone}`}>{request.recipientPhone}</a> : 'Chưa cung cấp'}</dd></div>
            <div><dt>Địa chỉ</dt><dd>{request.shippingAddress || 'Chưa cung cấp'}</dd></div>
          </dl>
        </section>

        <section className="custom-request-progress">
          <h2>Thành phần bó hoa</h2>
          <ul className="custom-request-items">
            {request.items.map((item) => (
              <li key={item.productId}>
                {item.productImage ? (
                  <img src={getProductImageUrl(item.productImage)} alt={item.productName} />
                ) : (
                  <span className="custom-flower-image-placeholder" aria-hidden="true" />
                )}
                <div>
                  <strong>{item.productName}</strong>
                  <span>{item.quantity} cành × {formatMoney(item.unitPrice)}</span>
                </div>
                <strong>{formatMoney(item.quantity * item.unitPrice)}</strong>
              </li>
            ))}
          </ul>
          <p className="custom-request-total">
            <span>{totalQuantity} cành · Tiền hoa</span>
            <strong>{formatMoney(subtotal)}</strong>
          </p>
          <p className="custom-request-total custom-request-fee">
            <span>Phí thiết kế (20%)</span>
            <strong>{formatMoney(serviceFee)}</strong>
          </p>
          <p className="custom-request-total custom-request-grand-total">
            <span>Tổng tạm tính</span>
            <strong>{formatMoney(totalAmount)}</strong>
          </p>
          <p className="custom-flower-price-note">Giá hiển thị là snapshot tại lúc gửi yêu cầu, chưa phải giá xác nhận cuối cùng.</p>
        </section>

        <section className="custom-request-progress">
          <h2>Thông tin bổ sung</h2>
          <div className="custom-request-additional">
            <div>
              <span>Ngày mong muốn</span>
              <strong>{formatDate(request.preferredDate)}</strong>
            </div>
            <div>
              <span>Ghi chú</span>
              <p>{request.note || 'Không có ghi chú.'}</p>
              {request.referenceImages?.length > 0 && (
                <div className="custom-flower-reference-previews" aria-label="Ảnh tham khảo">
                  {request.referenceImages.map((image, index) => (
                    <a key={`${index}-${image.length}`} href={image} target="_blank" rel="noreferrer" aria-label={`Mở ảnh tham khảo ${index + 1}`}>
                      <img src={image} alt={`Ảnh tham khảo ${index + 1}`} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </article>
      <CustomerRequestActions request={request} onUpdated={setRequest} />
      <Link className="custom-flower-back-link" to="/custom-orders">Trở về danh sách yêu cầu</Link>
    </main>
  )
}

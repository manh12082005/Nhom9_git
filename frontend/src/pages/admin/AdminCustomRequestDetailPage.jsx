import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequestStatusBadge from '../../components/custom-flower-order/RequestStatusBadge'
import { getAdminCustomFlowerRequest, updateCustomFlowerRequestStatus } from '../../services/customFlowerRequestService'
import { formatDate, formatMoney, getErrorMessage } from '../../utils/adminFormat'
import { Notice, PageHeader } from '../../components/admin/AdminPrimitives'
import { getProductImageUrl } from '../../services/productService'
import './AdminCustomRequestDetailPage.css'

const transitions = {
  PENDING: [{ status: 'CONFIRMED', label: 'Xác nhận yêu cầu' }],
  CONFIRMED: [{ status: 'PREPARING', label: 'Bắt đầu chuẩn bị' }],
  PREPARING: [{ status: 'SHIPPING', label: 'Chuyển sang đang giao' }],
  SHIPPING: [{ status: 'COMPLETED', label: 'Xác nhận đã giao' }],
}

export default function AdminCustomRequestDetailPage() {
  const { id } = useParams()
  const [request, setRequest] = useState(null)
  const [loadState, setLoadState] = useState('loading')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [retry, setRetry] = useState(0)
  const [loadedId, setLoadedId] = useState(null)

  useEffect(() => {
    let active = true
    getAdminCustomFlowerRequest(id)
      .then((result) => {
        if (!active) return
        setRequest(result)
        setLoadedId(id)
        setLoadState('loaded')
      })
      .catch((requestError) => {
        if (!active) return
        setError(getErrorMessage(requestError))
        setLoadedId(id)
        setLoadState(requestError?.response?.status === 404 ? 'not-found' : 'error')
      })
    return () => {
      active = false
    }
  }, [id, retry])

  const visibleLoadState = loadedId === id ? loadState : 'loading'

  const updateStatus = async (status) => {
    if (status === 'REJECTED' && !rejectionReason.trim()) {
      setError('Vui lòng nhập lý do từ chối.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const updated = await updateCustomFlowerRequestStatus(id, {
        status,
        ...(status === 'REJECTED' ? { rejectionReason: rejectionReason.trim() } : {}),
      })
      setRequest(updated)
      setRejectionReason('')
      setNotice('Đã cập nhật trạng thái yêu cầu.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (visibleLoadState === 'loading') {
    return <p className="custom-flower-state" role="status">Đang tải yêu cầu...</p>
  }
  if (visibleLoadState !== 'loaded') {
    return (
      <>
        <PageHeader title={visibleLoadState === 'not-found' ? 'Không tìm thấy yêu cầu' : 'Không thể tải yêu cầu'} />
        <Notice>{error}</Notice>
        {visibleLoadState === 'error' && (
          <button className="button button--secondary" type="button" onClick={() => {
            setLoadState('loading')
            setError('')
            setRetry((value) => value + 1)
          }}>
            Thử tải lại
          </button>
        )}
        <Link className="button button--quiet" to="/admin/custom-flower-requests">Về danh sách yêu cầu</Link>
      </>
    )
  }

  const calculatedSubtotal = request.items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  )
  const subtotal = request.subtotal ?? calculatedSubtotal
  const serviceFee = request.serviceFee ?? Math.round(subtotal * 0.2)
  const totalAmount = request.totalAmount ?? subtotal + serviceFee

  return (
    <>
      <PageHeader
        title={`Yêu cầu ${request.requestCode}`}
        description={`Gửi lúc ${formatDate(request.createdAt)}`}
        actions={<Link className="button button--secondary" to="/admin/custom-flower-requests">Danh sách yêu cầu</Link>}
      />
      {error && <Notice>{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <article className="order-detail">
        <section className="order-detail-section">
          <h2>Khách hàng và trạng thái</h2>
          <div className="order-customer">
            <strong>{request.customer?.fullName || 'Khách hàng'}</strong>
            <span>{request.customer?.email}</span>
            <span>{request.customer?.phone || 'Chưa có số điện thoại'}</span>
          </div>
          <RequestStatusBadge status={request.status} />
        </section>

        <section className="order-detail-section">
          <h2>Thông tin người nhận</h2>
          <dl className="order-address">
            <div><dt>Tên người nhận</dt><dd>{request.recipientName || 'Chưa cung cấp'}</dd></div>
            <div><dt>Số điện thoại</dt><dd>{request.recipientPhone || 'Chưa cung cấp'}</dd></div>
            <div><dt>Địa chỉ nhận hoa</dt><dd>{request.shippingAddress || 'Chưa cung cấp'}</dd></div>
          </dl>
        </section>

        <section className="order-detail-section">
          <h2>Thành phần bó hoa</h2>
          <ul className="order-summary-items">
            {request.items.map((item) => (
              <li key={item.productId}>
                <span className="admin-request-item">
                  {item.productImage && <img src={getProductImageUrl(item.productImage)} alt={item.productName} />}
                  <span>{item.productName} × {item.quantity}</span>
                </span>
                <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <p className="order-summary-total">
            <span>Tiền hoa</span>
            <strong>{formatMoney(subtotal)}</strong>
          </p>
          <p className="order-summary-total">
            <span>Phí thiết kế (20%)</span>
            <strong>{formatMoney(serviceFee)}</strong>
          </p>
          <p className="order-summary-total request-grand-total">
            <span>Tổng tạm tính</span>
            <strong>{formatMoney(totalAmount)}</strong>
          </p>
        </section>

        <section className="order-detail-section">
          <h2>Thông tin yêu cầu</h2>
          <dl className="order-address">
            <div><dt>Ngày mong muốn</dt><dd>{request.preferredDate ? formatDate(request.preferredDate) : 'Chưa chọn'}</dd></div>
            <div>
              <dt>Ghi chú</dt>
              <dd>{request.note || 'Không có ghi chú.'}</dd>
              {request.referenceImages?.length > 0 && (
                <div className="custom-flower-reference-previews" aria-label="Ảnh tham khảo">
                  {request.referenceImages.map((image, index) => (
                    <img key={`${index}-${image.length}`} src={image} alt={`Ảnh tham khảo ${index + 1}`} />
                  ))}
                </div>
              )}
            </div>
            {request.status === 'REJECTED' && (
              <div><dt>Lý do từ chối</dt><dd>{request.rejectionReason}</dd></div>
            )}
          </dl>
        </section>

        {transitions[request.status] && (
          <section className="order-detail-section" aria-label="Thao tác trạng thái">
            <h2>Cập nhật tiến độ</h2>
            {request.status === 'PENDING' && (
              <label className="field">
                <span>Lý do từ chối *</span>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Nhập lý do nếu cửa hàng không thể thực hiện"
                />
              </label>
            )}
            <div className="admin-request-actions">
              {transitions[request.status].map((transition) => (
                <button
                  className="button button--primary"
                  type="button"
                  key={transition.status}
                  disabled={saving}
                  onClick={() => updateStatus(transition.status)}
                >
                  {saving ? 'Đang cập nhật…' : transition.label}
                </button>
              ))}
              {request.status === 'PENDING' && (
                <button
                  className="button button--secondary"
                  type="button"
                  disabled={saving}
                  onClick={() => updateStatus('REJECTED')}
                >
                  Từ chối yêu cầu
                </button>
              )}
            </div>
          </section>
        )}
      </article>
    </>
  )
}

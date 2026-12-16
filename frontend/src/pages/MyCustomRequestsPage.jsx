import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import RequestStatusBadge from '../components/custom-flower-order/RequestStatusBadge'
import CustomerRequestActions from '../components/custom-flower-order/CustomerRequestActions'
import { getMyCustomFlowerRequests } from '../services/customFlowerRequestService'
import './CustomFlowerOrderPage.css'

const formatDate = (date) => new Date(date).toLocaleString('vi-VN')
const getErrorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể tải yêu cầu. Vui lòng thử lại.'
)

export default function MyCustomRequestsPage() {
  const [requests, setRequests] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0 })
  const [page, setPage] = useState(1)
  const [loadState, setLoadState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    getMyCustomFlowerRequests({ page, limit: 10 })
      .then((result) => {
        if (!active) return
        setRequests(result.items)
        setPagination(result.pagination || { page, totalPages: 0 })
        setLoadState(result.items.length ? 'loaded' : 'empty')
      })
      .catch((error) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error))
        setLoadState('error')
      })
    return () => {
      active = false
    }
  }, [page, retry])

  const retryRequests = () => {
    setLoadState('loading')
    setErrorMessage('')
    setRetry((current) => current + 1)
  }

  const changePage = (nextPage) => {
    setLoadState('loading')
    setErrorMessage('')
    setPage(nextPage)
  }

  const updateRequest = (updatedRequest) => {
    setRequests((current) => current.map((request) => (
      request.id === updatedRequest.id ? updatedRequest : request
    )))
  }

  return (
    <main className="custom-flower-page custom-requests-page">
      <header className="custom-flower-heading">
        <p className="custom-flower-eyebrow">Bloomify · Yêu cầu của tôi</p>
        <h1>Hoa đặt theo yêu cầu</h1>
        <p>Theo dõi thành phần và trạng thái xử lý các yêu cầu bạn đã gửi.</p>
        <Link to="/custom-flower-order">Tạo yêu cầu mới</Link>
      </header>

      {loadState === 'loading' && (
        <p className="custom-flower-state" role="status">Đang tải yêu cầu...</p>
      )}
      {loadState === 'error' && (
        <div className="custom-flower-state" role="alert">
          <p>{errorMessage}</p>
          <button type="button" onClick={retryRequests}>Thử tải lại</button>
        </div>
      )}
      {loadState === 'empty' && (
        <div className="custom-flower-state custom-flower-empty">
          <h2>Bạn chưa gửi yêu cầu nào</h2>
          <p>Chọn những cành hoa bạn yêu thích để bắt đầu thiết kế bó hoa.</p>
          <Link className="custom-flower-submit-link" to="/custom-flower-order">Chọn hoa</Link>
        </div>
      )}
      {loadState === 'loaded' && (
        <section className="custom-request-list" aria-label="Danh sách yêu cầu hoa theo yêu cầu">
          {requests.map((request) => {
            const quantity = request.items.reduce((total, item) => total + item.quantity, 0)
            return (
              <article className="custom-request-card" key={request.id}>
                <header>
                  <div>
                    <p className="custom-request-code">{request.requestCode}</p>
                    <time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time>
                  </div>
                  <RequestStatusBadge status={request.status} />
                </header>
                <p>{request.items.length} loại hoa · {quantity} cành</p>
                <CustomerRequestActions request={request} onUpdated={updateRequest} />
                <Link to={`/custom-orders/${request.id}`}>Xem chi tiết</Link>
              </article>
            )
          })}
        </section>
      )}
      {pagination.totalPages > 1 && (
        <nav className="custom-flower-pagination" aria-label="Phân trang yêu cầu">
          <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>
            Trang trước
          </button>
          <span>Trang {page} / {pagination.totalPages}</span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => changePage(page + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminCustomFlowerRequests } from '../../services/customFlowerRequestService'
import { formatDate, getErrorMessage } from '../../utils/adminFormat'
import { EmptyState, LoadingRows, Notice, PageHeader, Pagination, StatusLabel } from '../../components/admin/AdminPrimitives'

const statusLabels = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn thành',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
}

export default function CustomRequestManagementPage() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({})
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    getAdminCustomFlowerRequests({ page, limit: 10, search, status })
      .then((result) => {
        if (!active) return
        setRows(result.items)
        setMeta(result.pagination || {})
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [page, search, status, retry])

  const retryRequests = () => {
    setBusy(true)
    setError('')
    setRetry((value) => value + 1)
  }

  const changePage = (nextPage) => {
    setBusy(true)
    setError('')
    setPage(nextPage)
  }

  return (
    <>
      <PageHeader
        title="Yêu cầu hoa theo yêu cầu"
        description="Tiếp nhận và cập nhật tiến độ các bó hoa khách hàng đã yêu cầu."
      />
      {error && (
        <Notice>
          {error}
          <button className="button button--small button--secondary" type="button" onClick={retryRequests}>
            Thử tải lại
          </button>
        </Notice>
      )}
      <div className="toolbar">
        <label className="search-field">
          <span className="sr-only">Tìm yêu cầu</span>
          <input
            placeholder="Mã yêu cầu, tên hoặc email khách hàng"
            value={search}
            onChange={(event) => {
              setBusy(true)
              setError('')
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="field field--compact">
          <span className="sr-only">Lọc trạng thái yêu cầu</span>
          <select
            value={status}
            onChange={(event) => {
              setBusy(true)
              setError('')
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <span className="result-count">{meta.total ?? 0} yêu cầu</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mã yêu cầu / khách hàng</th>
              <th>Ngày gửi</th>
              <th>Loại hoa</th>
              <th>Trạng thái</th>
              <th><span className="sr-only">Thao tác</span></th>
            </tr>
          </thead>
          <tbody>
            {busy ? (
              <tr><td colSpan="5"><LoadingRows rows={4} columns={4} /></td></tr>
            ) : rows.map((request) => (
              <tr key={request.id}>
                <td>
                  <strong>{request.requestCode}</strong>
                  <small>{request.customer?.fullName || 'Khách hàng'}</small>
                </td>
                <td>{formatDate(request.createdAt)}</td>
                <td>{request.items.length}</td>
                <td>
                  <StatusLabel status={request.status}>
                    {statusLabels[request.status] || request.status}
                  </StatusLabel>
                </td>
                <td>
                  <Link className="button button--small button--secondary" to={`/admin/custom-flower-requests/${request.id}`}>
                    Xem chi tiết
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!busy && !rows.length && (
          <EmptyState title="Chưa có yêu cầu hoa">Các yêu cầu mới sẽ xuất hiện tại đây.</EmptyState>
        )}
      </div>
      <Pagination
        page={meta.page || page}
        totalPages={meta.totalPages || 1}
        onChange={changePage}
      />
    </>
  )
}

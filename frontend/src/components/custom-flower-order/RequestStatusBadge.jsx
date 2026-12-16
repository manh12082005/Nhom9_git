import './RequestStatusBadge.css'

const statusLabels = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn thành',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
}

export default function RequestStatusBadge({ status }) {
  return (
    <span className={`custom-request-status custom-request-status--${status?.toLowerCase() || 'unknown'}`}>
      {statusLabels[status] || 'Không xác định'}
    </span>
  )
}

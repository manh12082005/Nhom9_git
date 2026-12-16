import { useState } from 'react'
import {
  cancelMyCustomFlowerRequest,
  confirmMyCustomFlowerRequestReceived,
} from '../../services/customFlowerRequestService'

const errorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể cập nhật yêu cầu. Vui lòng thử lại.'
)

export default function CustomerRequestActions({ request, onUpdated }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const canCancel = request.status === 'PENDING'
  const canConfirmReceived = request.status === 'SHIPPING'

  if (!canCancel && !canConfirmReceived) return null

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      onUpdated(await action(request.id))
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="custom-request-actions">
      {canCancel && (
        <button className="custom-request-action custom-request-action--cancel" type="button" disabled={busy}
          onClick={() => window.confirm('Bạn có chắc muốn hủy yêu cầu đặt hoa này?') && run(cancelMyCustomFlowerRequest)}>
          {busy ? 'Đang cập nhật...' : 'Hủy yêu cầu'}
        </button>
      )}
      {canConfirmReceived && (
        <button className="custom-request-action" type="button" disabled={busy}
          onClick={() => window.confirm('Xác nhận bạn đã nhận được hoa? Yêu cầu sẽ chuyển sang hoàn thành.') && run(confirmMyCustomFlowerRequestReceived)}>
          {busy ? 'Đang cập nhật...' : 'Đã nhận được hàng'}
        </button>
      )}
      {error && <p className="custom-request-action-error" role="alert">{error}</p>}
    </div>
  )
}

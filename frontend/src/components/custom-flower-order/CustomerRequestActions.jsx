import { useState } from 'react'
import {
  cancelMyCustomFlowerRequest,
  confirmMyCustomFlowerRequestReceived,
} from '../../services/customFlowerRequestService'
import ConfirmationDialog from '../ConfirmationDialog'

const errorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể cập nhật yêu cầu. Vui lòng thử lại.'
)

export default function CustomerRequestActions({ request, onUpdated }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const canCancel = request.status === 'PENDING'
  const canConfirmReceived = request.status === 'SHIPPING'

  if (!canCancel && !canConfirmReceived) return null

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      onUpdated(await action(request.id))
      setConfirmation(null)
    } catch (requestError) {
      setConfirmation(null)
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="custom-request-actions">
      {canCancel && (
        <button className="custom-request-action custom-request-action--cancel" type="button" disabled={busy}
          onClick={() => setConfirmation('cancel')}>
          {busy ? 'Đang cập nhật...' : 'Hủy yêu cầu'}
        </button>
      )}
      {canConfirmReceived && (
        <button className="custom-request-action" type="button" disabled={busy}
          onClick={() => setConfirmation('received')}>
          {busy ? 'Đang cập nhật...' : 'Đã nhận được hàng'}
        </button>
      )}
      {error && <p className="custom-request-action-error" role="alert">{error}</p>}
      {confirmation && (
        <ConfirmationDialog
          title={confirmation === 'cancel' ? 'Hủy yêu cầu đặt hoa?' : 'Xác nhận đã nhận hoa?'}
          confirmLabel={confirmation === 'cancel' ? 'Hủy yêu cầu' : 'Đã nhận hoa'}
          busy={busy}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => run(confirmation === 'cancel' ? cancelMyCustomFlowerRequest : confirmMyCustomFlowerRequestReceived)}
        >
          {confirmation === 'cancel'
            ? 'Yêu cầu hoa đang chờ xác nhận sẽ được hủy và không thể tiếp tục xử lý.'
            : 'Xác nhận yêu cầu đã nhận hoa để chuyển trạng thái sang hoàn thành.'}
        </ConfirmationDialog>
      )}
    </div>
  )
}

import { useState } from 'react'
import { cancelCustomerOrder, markCustomerOrderReceived } from '../services/orderService'
import ConfirmationDialog from './ConfirmationDialog'

function CustomerOrderActions({ order, onOrderUpdated }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const canCancel = order.status === 'PENDING'
  const canConfirmReceipt = order.status === 'SHIPPING'

  if (!canCancel && !canConfirmReceipt && !message && !error) {
    return null
  }

  const handleAction = async (action) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (action === 'cancel') {
        await cancelCustomerOrder(order.id)
      } else {
        await markCustomerOrderReceived(order.id)
      }
      onOrderUpdated({ ...order, status: action === 'cancel' ? 'CANCELLED' : 'COMPLETED' })
      setShowCancelDialog(false)
      setMessage(action === 'cancel' ? 'Đơn hàng đã được hủy.' : 'Đã xác nhận nhận hàng. Đơn hàng đã hoàn tất.')
    } catch (requestError) {
      setShowCancelDialog(false)
      setError(
        requestError?.response?.data?.message ||
          requestError?.response?.data?.error?.message ||
          'Không thể cập nhật đơn hàng. Vui lòng tải lại và thử lại.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="customer-order-actions" aria-live="polite">
      {canCancel && (
        <button
          className="secondary-button customer-order-cancel"
          type="button"
          disabled={busy}
          onClick={() => setShowCancelDialog(true)}
        >
          {busy ? 'Đang xử lý…' : 'Hủy đơn hàng'}
        </button>
      )}
      {canConfirmReceipt && (
        <button
          className="primary-button"
          type="button"
          disabled={busy}
          onClick={() => handleAction('received')}
        >
          {busy ? 'Đang xử lý…' : 'Đã nhận được hàng'}
        </button>
      )}
      {error && <p className="customer-order-action-message is-error" role="alert">{error}</p>}
      {message && <p className="customer-order-action-message" role="status">{message}</p>}
      {showCancelDialog && (
        <ConfirmationDialog
          title="Hủy đơn hàng?"
          confirmLabel="Hủy đơn hàng"
          busy={busy}
          onCancel={() => setShowCancelDialog(false)}
          onConfirm={() => handleAction('cancel')}
        >
          Đơn hàng đang chờ xác nhận sẽ được hủy và không thể tiếp tục xử lý. Bạn có muốn hủy đơn này không?
        </ConfirmationDialog>
      )}
    </div>
  )
}

export default CustomerOrderActions

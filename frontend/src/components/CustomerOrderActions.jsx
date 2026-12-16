import { useState } from 'react'
import { cancelCustomerOrder, markCustomerOrderReceived } from '../services/orderService'

function CustomerOrderActions({ order, onOrderUpdated }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const canCancel = order.status === 'PENDING'
  const canConfirmReceipt = order.status === 'SHIPPING'

  if (!canCancel && !canConfirmReceipt && !message && !error) {
    return null
  }

  const handleAction = async (action) => {
    if (action === 'cancel' && !window.confirm('Bạn có chắc muốn hủy đơn hàng đang chờ xác nhận này?')) {
      return
    }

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
      setMessage(action === 'cancel' ? 'Đơn hàng đã được hủy.' : 'Đã xác nhận nhận hàng. Đơn hàng đã hoàn tất.')
    } catch (requestError) {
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
          onClick={() => handleAction('cancel')}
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
    </div>
  )
}

export default CustomerOrderActions

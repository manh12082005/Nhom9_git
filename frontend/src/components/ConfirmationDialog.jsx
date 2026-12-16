import { useEffect, useRef } from 'react'
import './ConfirmationDialog.css'

export default function ConfirmationDialog({
  title,
  children,
  confirmLabel = 'Xác nhận',
  busy = false,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="confirmation-dialog"
      aria-labelledby="confirmation-dialog-title"
      aria-describedby="confirmation-dialog-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
    >
      <div className="confirmation-dialog-content">
        <p className="confirmation-dialog-eyebrow">BLOOMIFY · XÁC NHẬN</p>
        <h2 id="confirmation-dialog-title">{title}</h2>
        <div id="confirmation-dialog-description" className="confirmation-dialog-description">
          {children}
        </div>
        <div className="confirmation-dialog-actions">
          <button type="button" className="confirmation-dialog-back" disabled={busy} onClick={onCancel}>
            Quay lại
          </button>
          <button type="button" className="confirmation-dialog-confirm" disabled={busy} onClick={onConfirm}>
            {busy ? 'Đang xử lý…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

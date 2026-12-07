export function PageHeader({ title, description, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  )
}

export function StatusLabel({ children, status }) {
  const kind = status === 'ACTIVE' || status === 'AVAILABLE' || status === 'COMPLETED'
    ? 'positive'
    : status === 'INACTIVE' || status === 'UNAVAILABLE' || status === 'CANCELLED'
      ? 'muted'
      : 'pending'
  return <span className={`status-label status-label--${kind}`}>{children}</span>
}

export function Notice({ children, kind = 'error', onClose }) {
  return (
    <div className={`notice notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && <button className="notice-close" type="button" onClick={onClose} aria-label="Đóng thông báo">×</button>}
    </div>
  )
}

export function LoadingRows({ rows = 5, columns = 4 }) {
  return (
    <div className="loading-rows" role="status" aria-label="Đang tải dữ liệu">
      {Array.from({ length: rows }, (_, row) => (
        <div className="loading-row" key={row}>
          {Array.from({ length: columns }, (_, column) => <span className="loading-line" key={column} />)}
        </div>
      ))}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <nav className="pagination" aria-label="Phân trang">
      <button type="button" className="button button--secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trước</button>
      <span>Trang {page} / {totalPages}</span>
      <button type="button" className="button button--secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Sau</button>
    </nav>
  )
}

export function EmptyState({ title, children }) {
  return <div className="empty-state"><h2>{title}</h2><p>{children}</p></div>
}

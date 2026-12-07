export const formatMoney = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(value) || 0)
export const formatDate = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—'
export const getErrorMessage = (error) => error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.'
export const getRows = (response) => Array.isArray(response?.data) ? response.data : []
export const getMeta = (response) => response?.meta || { page: 1, totalPages: 1, total: 0 }

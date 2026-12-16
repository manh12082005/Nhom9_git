import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchAccountProfile } from '../services/accountService'
import { createCustomFlowerRequest, getAvailableFlowers } from '../services/customFlowerRequestService'
import { getProductImageUrl } from '../services/productService'
import './CustomFlowerOrderPage.css'

const formatMoney = (value) => `${Number(value).toLocaleString('vi-VN')} đ`
const getErrorMessage = (error) => (
  error?.response?.data?.error?.message
  || error?.response?.data?.message
  || 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.'
)
const validateRecipientInfo = (values) => {
  const errors = {}
  const recipientName = values.recipientName.trim()
  const recipientPhone = values.recipientPhone.trim()
  const shippingAddress = values.shippingAddress.trim()

  if (recipientName.length < 2 || recipientName.length > 100) {
    errors.recipientName = 'Tên người nhận phải có từ 2 đến 100 ký tự.'
  }
  if (recipientPhone.length < 8 || recipientPhone.length > 30) {
    errors.recipientPhone = 'Số điện thoại phải có từ 8 đến 30 ký tự.'
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 300) {
    errors.shippingAddress = 'Địa chỉ nhận hoa phải có từ 5 đến 300 ký tự.'
  }

  return errors
}
const getTodayDateValue = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const validatePreferredDate = (value) => {
  if (!value) return 'Vui lòng chọn ngày muốn nhận hoa.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Ngày mong muốn không hợp lệ.'
  }
  const parsedDate = new Date(`${value}T00:00:00`)
  const normalizedDate = Number.isNaN(parsedDate.getTime())
    ? ''
    : `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`
  if (normalizedDate !== value) {
    return 'Ngày mong muốn không hợp lệ.'
  }
  if (value < getTodayDateValue()) {
    return 'Ngày nhận hoa không thể là ngày đã qua.'
  }
  return ''
}

export default function CustomFlowerOrderPage() {
  const [flowers, setFlowers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0 })
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [selectedFlowers, setSelectedFlowers] = useState([])
  const [note, setNote] = useState('')
  const [referenceImages, setReferenceImages] = useState([])
  const [imageError, setImageError] = useState('')
  const [preferredDate, setPreferredDate] = useState(getTodayDateValue)
  const [preferredDateError, setPreferredDateError] = useState('')
  const [recipientInfo, setRecipientInfo] = useState({
    recipientName: '',
    recipientPhone: '',
    shippingAddress: '',
  })
  const [recipientErrors, setRecipientErrors] = useState({})
  const [loadState, setLoadState] = useState('loading')
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    fetchAccountProfile()
      .then((data) => {
        if (!active || !data?.user) return
        setRecipientInfo((current) => ({
          recipientName: current.recipientName || data.user.fullName || '',
          recipientPhone: current.recipientPhone || data.user.phone || '',
          shippingAddress: current.shippingAddress || data.user.address || '',
        }))
      })
      .catch(() => {
        // Profile prefill is best-effort; customers can enter recipient details manually.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    getAvailableFlowers({ q: search, page, limit: 12 })
      .then((result) => {
        if (!active) return
        setFlowers(result.items)
        setPagination(result.pagination || { page, totalPages: 0 })
        setLoadState(result.items.length ? 'loaded' : 'empty')
      })
      .catch((error) => {
        if (!active) return
        setLoadError(getErrorMessage(error))
        setLoadState('error')
      })

    return () => {
      active = false
    }
  }, [page, search, retry])

  const totalQuantity = useMemo(
    () => selectedFlowers.reduce((total, flower) => total + flower.quantity, 0),
    [selectedFlowers],
  )
  const estimatedTotal = useMemo(
    () => selectedFlowers.reduce(
      (total, flower) => total + flower.unitPrice * flower.quantity,
      0,
    ),
    [selectedFlowers],
  )
  const estimatedServiceFee = Math.round(estimatedTotal * 0.2)
  const estimatedGrandTotal = estimatedTotal + estimatedServiceFee

  const addFlower = (flower) => {
    setSubmitError('')
    setSelectedFlowers((current) => {
      const existing = current.find((item) => item.productId === flower.productId)
      if (existing) {
        return current.map((item) => (
          item.productId === flower.productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ))
      }
      return [...current, { ...flower, quantity: 1 }]
    })
  }

  const changeQuantity = (productId, amount) => {
    setSelectedFlowers((current) => current.map((flower) => (
      flower.productId === productId
        ? { ...flower, quantity: Math.max(1, flower.quantity + amount) }
        : flower
    )))
  }

  const removeFlower = (productId) => {
    setSelectedFlowers((current) => current.filter((flower) => flower.productId !== productId))
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const nextSearch = searchInput.trim()
    setLoadState('loading')
    setLoadError('')
    if (page === 1 && search === nextSearch) {
      setRetry((current) => current + 1)
      return
    }
    setPage(1)
    setSearch(nextSearch)
  }

  const changePage = (nextPage) => {
    setLoadState('loading')
    setLoadError('')
    setPage(nextPage)
  }

  const retryCatalog = () => {
    setLoadState('loading')
    setLoadError('')
    setRetry((current) => current + 1)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!selectedFlowers.length) {
      setSubmitError('Vui lòng chọn ít nhất một loại hoa.')
      return
    }

    const validationErrors = validateRecipientInfo(recipientInfo)
    setRecipientErrors(validationErrors)
    if (Object.keys(validationErrors).length) {
      setSubmitError('Vui lòng nhập đầy đủ thông tin người nhận hợp lệ.')
      return
    }

    const dateError = validatePreferredDate(preferredDate)
    setPreferredDateError(dateError)
    if (dateError) {
      setSubmitError('Vui lòng kiểm tra lại ngày mong muốn nhận hoa.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')
    try {
      const payload = {
        items: selectedFlowers.map(({ productId, quantity }) => ({ productId, quantity })),
        recipientName: recipientInfo.recipientName.trim(),
        recipientPhone: recipientInfo.recipientPhone.trim(),
        shippingAddress: recipientInfo.shippingAddress.trim(),
        note: note.trim(),
        referenceImages,
        ...(preferredDate ? { preferredDate } : {}),
      }
      const request = await createCustomFlowerRequest(payload)
      navigate(`/custom-orders/${request.id}`)
    } catch (error) {
      setSubmitError(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="custom-flower-page">
      <header className="custom-flower-heading">
        <p className="custom-flower-eyebrow">Bloomify · Thiết kế theo lựa chọn của bạn</p>
        <h1>Design Your Own Bouquet</h1>
        <p>Chọn những cành hoa bạn yêu thích. Cửa hàng sẽ tiếp nhận và xác nhận yêu cầu.</p>
        <Link to="/custom-orders">Xem yêu cầu hoa theo yêu cầu của tôi</Link>
      </header>

      <div className="custom-flower-layout">
        <section className="custom-flower-catalog" aria-labelledby="available-flowers-title">
          <div className="custom-flower-section-heading">
            <div>
              <p className="custom-flower-eyebrow">Hoa lẻ</p>
              <h2 id="available-flowers-title">Chọn thành phần bó hoa</h2>
            </div>
            <form className="custom-flower-search" onSubmit={handleSearch} role="search">
              <label className="sr-only" htmlFor="custom-flower-search">Tìm hoa lẻ</label>
              <input
                id="custom-flower-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm tên hoa"
              />
              <button type="submit">Tìm</button>
            </form>
          </div>

          {loadState === 'loading' && (
            <p className="custom-flower-state" role="status">Đang tải danh sách hoa...</p>
          )}
          {loadState === 'error' && (
            <div className="custom-flower-state" role="alert">
              <p>{loadError}</p>
              <button type="button" onClick={retryCatalog}>Thử lại</button>
            </div>
          )}
          {loadState === 'empty' && (
            <p className="custom-flower-state">Hiện chưa có hoa lẻ phù hợp. Vui lòng thử lại sau.</p>
          )}
          {loadState === 'loaded' && (
            <div className="custom-flower-grid">
              {flowers.map((flower) => {
                const isSelected = selectedFlowers.some((item) => item.productId === flower.productId)
                return (
                  <article className="custom-flower-card" key={flower.productId}>
                    {flower.image ? (
                      <img src={getProductImageUrl(flower.image)} alt={flower.name} />
                    ) : (
                      <div className="custom-flower-image-placeholder" aria-hidden="true" />
                    )}
                    <div className="custom-flower-card-copy">
                      <h3>{flower.name}</h3>
                      <p>{flower.description || 'Chưa có mô tả.'}</p>
                      <span className="custom-flower-availability">Đang có sẵn</span>
                      <strong>{formatMoney(flower.unitPrice)} <span>/ cành</span></strong>
                      <button
                        type="button"
                        className="custom-flower-add"
                        aria-label={`Thêm ${flower.name} vào lựa chọn`}
                        onClick={() => addFlower(flower)}
                      >
                        {isSelected ? 'Thêm 1 cành' : 'Thêm vào lựa chọn'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav className="custom-flower-pagination" aria-label="Phân trang hoa lẻ">
              <button
                type="button"
                disabled={page <= 1 || loadState === 'loading'}
                onClick={() => changePage(page - 1)}
              >
                Trang trước
              </button>
              <span>Trang {page} / {pagination.totalPages}</span>
              <button
                type="button"
                disabled={page >= pagination.totalPages || loadState === 'loading'}
                onClick={() => changePage(page + 1)}
              >
                Trang sau
              </button>
            </nav>
          )}
        </section>

        <aside className="custom-flower-selection" aria-labelledby="selection-title">
          <div className="custom-flower-section-heading">
            <div>
              <p className="custom-flower-eyebrow">Lựa chọn của bạn</p>
              <h2 id="selection-title">Thành phần bó hoa</h2>
            </div>
            <span>{totalQuantity} cành</span>
          </div>

          {selectedFlowers.length === 0 ? (
            <p className="custom-flower-selection-empty">Thêm hoa từ danh sách để bắt đầu.</p>
          ) : (
            <ul className="custom-flower-selected-list">
              {selectedFlowers.map((flower) => (
                <li key={flower.productId}>
                  <div className="custom-flower-selected-details">
                    {flower.image ? (
                      <img src={getProductImageUrl(flower.image)} alt="" />
                    ) : (
                      <span className="custom-flower-selected-placeholder" aria-hidden="true" />
                    )}
                    <span>
                      <strong>{flower.name}</strong>
                      <small>{formatMoney(flower.unitPrice)} / cành</small>
                    </span>
                  </div>
                  <div className="custom-flower-quantity">
                    <button
                      type="button"
                      aria-label={`Giảm số lượng ${flower.name}`}
                      disabled={flower.quantity <= 1}
                      onClick={() => changeQuantity(flower.productId, -1)}
                    >
                      −
                    </button>
                    <span aria-live="polite">{flower.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Tăng số lượng ${flower.name}`}
                      onClick={() => changeQuantity(flower.productId, 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="custom-flower-remove"
                    aria-label={`Xóa ${flower.name} khỏi lựa chọn`}
                    onClick={() => removeFlower(flower.productId)}
                  >
                    Xóa
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form className="custom-flower-request-form" onSubmit={handleSubmit} noValidate>
            <div className="custom-flower-recipient-fields" aria-label="Thông tin người nhận">
              <p className="custom-flower-recipient-heading">Thông tin người nhận</p>
              <label htmlFor="custom-recipient-name">
                <span>Tên người nhận *</span>
                <input
                  id="custom-recipient-name"
                  name="recipientName"
                  autoComplete="name"
                  maxLength={100}
                  value={recipientInfo.recipientName}
                  aria-invalid={Boolean(recipientErrors.recipientName)}
                  aria-describedby={recipientErrors.recipientName ? 'custom-recipient-name-error' : undefined}
                  onChange={(event) => {
                    setRecipientInfo((current) => ({ ...current, recipientName: event.target.value }))
                    setRecipientErrors((current) => ({ ...current, recipientName: '' }))
                  }}
                />
                {recipientErrors.recipientName && <span id="custom-recipient-name-error" className="custom-flower-form-error" role="alert">{recipientErrors.recipientName}</span>}
              </label>
              <label htmlFor="custom-recipient-phone">
                <span>Số điện thoại *</span>
                <input
                  id="custom-recipient-phone"
                  name="recipientPhone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={recipientInfo.recipientPhone}
                  aria-invalid={Boolean(recipientErrors.recipientPhone)}
                  aria-describedby={recipientErrors.recipientPhone ? 'custom-recipient-phone-error' : undefined}
                  onChange={(event) => {
                    setRecipientInfo((current) => ({ ...current, recipientPhone: event.target.value }))
                    setRecipientErrors((current) => ({ ...current, recipientPhone: '' }))
                  }}
                />
                {recipientErrors.recipientPhone && <span id="custom-recipient-phone-error" className="custom-flower-form-error" role="alert">{recipientErrors.recipientPhone}</span>}
              </label>
              <label htmlFor="custom-recipient-address">
                <span>Địa chỉ nhận hoa *</span>
                <input
                  id="custom-recipient-address"
                  name="shippingAddress"
                  autoComplete="street-address"
                  maxLength={300}
                  value={recipientInfo.shippingAddress}
                  aria-invalid={Boolean(recipientErrors.shippingAddress)}
                  aria-describedby={recipientErrors.shippingAddress ? 'custom-recipient-address-error' : undefined}
                  onChange={(event) => {
                    setRecipientInfo((current) => ({ ...current, shippingAddress: event.target.value }))
                    setRecipientErrors((current) => ({ ...current, shippingAddress: '' }))
                  }}
                />
                {recipientErrors.shippingAddress && <span id="custom-recipient-address-error" className="custom-flower-form-error" role="alert">{recipientErrors.shippingAddress}</span>}
              </label>
            </div>
            <label>
              <span>Ghi chú cho cửa hàng</span>
              <textarea
                rows="3"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Màu sắc hoặc cách kết hợp bạn mong muốn"
              />
            </label>
            <label>
              <span>Ảnh tham khảo (tối đa 3 ảnh, mỗi ảnh 2 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={async (event) => {
                  setImageError('')
                  const files = Array.from(event.target.files || [])
                  if (files.length > 3) {
                    setImageError('Bạn chỉ có thể tải tối đa 3 ảnh.')
                    event.target.value = ''
                    return
                  }
                  const invalidFile = files.find((file) => (
                    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
                    || file.size > 2 * 1024 * 1024
                  ))
                  if (invalidFile) {
                    setImageError('Ảnh phải là JPG, PNG hoặc WebP và không quá 2 MB mỗi ảnh.')
                    event.target.value = ''
                    return
                  }
                  const images = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
                    const reader = new FileReader()
                    reader.onload = () => resolve(reader.result)
                    reader.onerror = reject
                    reader.readAsDataURL(file)
                  })))
                  setReferenceImages(images)
                }}
              />
            </label>
            {imageError && <p className="custom-flower-form-error" role="alert">{imageError}</p>}
            {referenceImages.length > 0 && (
              <div className="custom-flower-reference-previews" aria-label="Ảnh tham khảo đã chọn">
                {referenceImages.map((image, index) => (
                  <img key={`${index}-${image.length}`} src={image} alt={`Ảnh tham khảo ${index + 1}`} />
                ))}
              </div>
            )}
            <label>
              <span>Ngày mong muốn nhận hoa</span>
              <input
                type="date"
                value={preferredDate}
                min={getTodayDateValue()}
                aria-invalid={Boolean(preferredDateError)}
                aria-describedby={preferredDateError ? 'preferred-date-error' : undefined}
                onChange={(event) => {
                  const value = event.target.value
                  setPreferredDate(value)
                  setPreferredDateError(validatePreferredDate(value))
                  setSubmitError('')
                }}
              />
              {preferredDateError && (
                <span id="preferred-date-error" className="custom-flower-form-error" role="alert">
                  {preferredDateError}
                </span>
              )}
            </label>
            <div className="custom-flower-estimate">
              <span>Tiền hoa tạm tính</span>
              <strong>{formatMoney(estimatedTotal)}</strong>
              <span>Phí thiết kế (20%)</span>
              <strong>{formatMoney(estimatedServiceFee)}</strong>
              <span className="custom-flower-estimate-total">Tổng tạm tính</span>
              <strong className="custom-flower-estimate-total">{formatMoney(estimatedGrandTotal)}</strong>
            </div>
            <p className="custom-flower-price-note">
              Phí thiết kế 20% đã được cộng vào tổng tạm tính. Cửa hàng sẽ xác nhận giá cuối cùng.
            </p>
            {submitError && <p className="custom-flower-form-error" role="alert">{submitError}</p>}
            <button
              type="submit"
              className="custom-flower-submit"
              disabled={!selectedFlowers.length || isSubmitting}
            >
              {isSubmitting ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu'}
            </button>
          </form>
        </aside>
      </div>
    </main>
  )
}

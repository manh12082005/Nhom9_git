import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { getProductDetail } from '../services/productService'

const formatPrice = (price) => `${Number(price).toLocaleString('vi-VN')} đ`

function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isLoadingSession } = useAuth()
  const { addItem, isMutating, errorMessage, clearError } = useCart()
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')
  const [quantity, setQuantity] = useState('1')
  const [cartNotice, setCartNotice] = useState('')

  const loadProduct = async () => {
    setStatus('loading')

    try {
      const data = await getProductDetail(id)
      setProduct(data)
      setStatus('success')
    } catch (error) {
      if (error.response?.status === 404) {
        setStatus('not-found')
      } else {
        setStatus('error')
      }
    }
  }

  const handleAddToCart = async (event) => {
    event.preventDefault()
    clearError()
    setCartNotice('')
    const quantityValue = Number(quantity)

    if (!Number.isInteger(quantityValue) || quantityValue < 1 || quantityValue > 20) {
      setCartNotice('Số lượng cần là số nguyên từ 1 đến 20.')
      return
    }

    try {
      await addItem({ productId: id, quantity: quantityValue })
      setCartNotice('Đã thêm hoa vào giỏ hàng.')
    } catch (error) {
      if (error.response?.status === 401) {
        navigate('/login', { state: { from: `/products/${id}` } })
      }
    }
  }

  useEffect(() => {
    let ignore = false

    const loadInitialProduct = async () => {
      try {
        const data = await getProductDetail(id)
        if (!ignore) {
          setProduct(data)
          setStatus('success')
        }
      } catch (error) {
        if (!ignore) {
          if (error.response?.status === 404) {
            setStatus('not-found')
          } else {
            setStatus('error')
          }
        }
      }
    }

    loadInitialProduct()

    return () => {
      ignore = true
    }
  }, [id])

  if (status === 'loading') {
    return (
      <main className="page state-page">
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải chi tiết hoa...
        </div>
      </main>
    )
  }

  if (status === 'not-found') {
    return (
      <main className="page state-page">
        <div className="state-panel">
          <h1>Không tìm thấy hoa</h1>
          <p>Hoa này không còn khả dụng hoặc không tồn tại.</p>
          <Link className="primary-button" to="/products">Quay lại catalog</Link>
        </div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="page state-page">
        <div className="state-panel" role="alert">
          <h1>Không thể tải chi tiết hoa</h1>
          <p>Máy chủ hoặc kết nối đang gặp sự cố.</p>
          <button type="button" className="primary-button" onClick={loadProduct}>
            Thử lại
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="page product-detail-page">
      <Link className="back-link" to="/products">← Quay lại catalog</Link>
      <section className="product-detail-layout">
        <ProductImage
          className="product-detail-image"
          src={product.image}
          alt={`Hoa ${product.name}`}
        />
        <div className="product-detail-info">
          {product.category?.name && (
            <p className="eyebrow">
              {product.category.parentCategory?.name
                ? `${product.category.parentCategory.name} / ${product.category.name}`
                : product.category.name}
            </p>
          )}
          <h1>{product.name}</h1>
          <p className="product-detail-price">{formatPrice(product.price)}</p>
          <p className="product-description">{product.description}</p>
          {user?.role === 'CUSTOMER' ? (
            <form className="product-add-form" onSubmit={handleAddToCart} noValidate>
              <label htmlFor="product-quantity">Số lượng</label>
              <input
                id="product-quantity"
                type="number"
                min="1"
                max="20"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                disabled={isMutating}
              />
              <button
                type="submit"
                className="primary-button"
                disabled={isMutating || isLoadingSession}
              >
                {isMutating ? 'Đang thêm...' : 'Thêm vào giỏ'}
              </button>
            </form>
          ) : !isLoadingSession && !user ? (
            <Link
              className="primary-button"
              to="/login"
              state={{ from: `/products/${id}` }}
            >
              Đăng nhập để thêm vào giỏ
            </Link>
          ) : null}
          {cartNotice ? (
            <p className="cart-feedback" role="status" aria-live="polite">
              {cartNotice}
            </p>
          ) : null}
          {errorMessage ? (
            <p className="cart-feedback is-error" role="alert">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  )
}

export default ProductDetailPage

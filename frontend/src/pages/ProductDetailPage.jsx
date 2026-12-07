import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductImage from '../components/ProductImage'
import { getProductDetail } from '../services/productService'

const formatPrice = (price) => `${Number(price).toLocaleString('vi-VN')} đ`

function ProductDetailPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')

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
          <Link className="primary-button" to="/">Quay lại catalog</Link>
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
      <Link className="back-link" to="/">← Quay lại catalog</Link>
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
        </div>
      </section>
    </main>
  )
}

export default ProductDetailPage

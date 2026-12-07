import { useEffect, useState } from 'react'
import CategoryNavigation from '../components/CategoryNavigation'
import ProductCard from '../components/ProductCard'
import { getCatalog, getCategories } from '../services/productService'

const loadCatalogData = (categoryId) => Promise.all([
  getCategories(),
  getCatalog(categoryId),
])

function CatalogPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const [expandedCategoryId, setExpandedCategoryId] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let ignore = false

    const loadInitialCatalog = async () => {
      try {
        const [categoryData, productData] = await loadCatalogData(selectedCategoryId)
        if (!ignore) {
          setCategories(categoryData)
          setProducts(productData)
          setStatus(productData.length > 0 ? 'success' : 'empty')
        }
      } catch {
        if (!ignore) {
          setStatus('error')
        }
      }
    }

    loadInitialCatalog()

    return () => {
      ignore = true
    }
  }, [selectedCategoryId])

  const handleCategorySelect = (categoryId) => {
    if (categoryId === selectedCategoryId) {
      return
    }

    setStatus('loading')
    setSelectedCategoryId(categoryId)
  }

  const handleCategoryOpen = (categoryId) => {
    setExpandedCategoryId(categoryId)
  }

  const handleCategoryClose = () => {
    setExpandedCategoryId(null)
  }

  const handleRetry = async () => {
    setStatus('loading')

    try {
      const [categoryData, productData] = await loadCatalogData(selectedCategoryId)
      setCategories(categoryData)
      setProducts(productData)
      setStatus(productData.length > 0 ? 'success' : 'empty')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="page catalog-page">
      <header className="catalog-heading">
        <p className="eyebrow">Bộ sưu tập</p>
        <h1>Hoa tươi</h1>
      </header>

      <CategoryNavigation
        categories={categories}
        expandedCategoryId={expandedCategoryId}
        selectedCategoryId={selectedCategoryId}
        onSelect={handleCategorySelect}
        onOpen={handleCategoryOpen}
        onClose={handleCategoryClose}
      />

      {status === 'loading' && (
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải catalog...
        </div>
      )}

      {status === 'empty' && (
        <div className="state-panel">
          <h2>{selectedCategoryId ? 'Danh mục chưa có hoa khả dụng' : 'Chưa có hoa khả dụng'}</h2>
          <p>
            {selectedCategoryId
              ? 'Thử chọn danh mục khác để xem thêm sản phẩm.'
              : 'Vui lòng quay lại sau để xem bộ sưu tập mới.'}
          </p>
          {selectedCategoryId && (
            <button type="button" className="primary-button" onClick={() => handleCategorySelect(null)}>
              Xem tất cả hoa
            </button>
          )}
        </div>
      )}

      {status === 'error' && (
        <div className="state-panel" role="alert">
          <h2>Không thể tải catalog</h2>
          <p>Máy chủ hoặc kết nối đang gặp sự cố.</p>
          <button type="button" className="primary-button" onClick={handleRetry}>
            Thử lại
          </button>
        </div>
      )}

      {status === 'success' && (
        <section className="product-grid" aria-label="Danh sách hoa khả dụng">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </section>
      )}
    </main>
  )
}

export default CatalogPage

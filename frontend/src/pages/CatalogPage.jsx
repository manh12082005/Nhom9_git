import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import CategoryNavigation from '../components/CategoryNavigation'
import ProductCard from '../components/ProductCard'
import { getCatalog, getCategories } from '../services/productService'

const loadCatalogData = (criteria) => Promise.all([
  getCategories(),
  getCatalog(criteria),
])

const normalizeCategoryName = (value) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd')
  .trim()
  .toLocaleLowerCase('vi-VN')

const findCategoryFromQuery = (categories, query) => {
  const normalizedQuery = normalizeCategoryName(query)
  if (normalizedQuery.length < 3) return null

  const allCategories = categories.flatMap((category) => [category, ...category.children])
  const matches = allCategories.filter((category) => {
    const name = normalizeCategoryName(category.name)
    return name === normalizedQuery || name.includes(normalizedQuery)
  })
  return matches.length === 1 ? matches[0] : null
}

function CatalogPage() {
  const location = useLocation()
  const initialParams = new URLSearchParams(location.search)
  const initialPage = Number(initialParams.get('page'))
  const initialSort = initialParams.get('sort')
  const initialQuery = initialParams.get('q') || ''
  const initialCategoryId = initialParams.get('categoryId')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategoryId, setSelectedCategoryId] = useState(initialCategoryId)
  const [expandedCategoryId, setExpandedCategoryId] = useState(null)
  const [searchInput, setSearchInput] = useState(initialQuery)
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [sort, setSort] = useState(
    ['price_asc', 'price_desc'].includes(initialSort) ? initialSort : '',
  )
  const [page, setPage] = useState(
    Number.isSafeInteger(initialPage) && initialPage > 0 ? initialPage : 1,
  )
  const [pagination, setPagination] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let ignore = false

    const loadInitialCatalog = async () => {
      try {
        const [categoryData, catalogData] = await loadCatalogData({
          q: searchQuery,
          categoryId: selectedCategoryId,
          sort,
          page,
        })
        if (!ignore) {
          setCategories(categoryData)
          setProducts(catalogData.items)
          setPagination(catalogData.pagination)
          setStatus(catalogData.items.length > 0 ? 'success' : 'empty')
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
  }, [page, searchQuery, selectedCategoryId, sort])

  const handleCategorySelect = (categoryId) => {
    if (categoryId === selectedCategoryId) {
      return
    }

    setStatus('loading')
    setPage(1)
    setSelectedCategoryId(categoryId)
  }

  const handleCategoryOpen = (categoryId) => {
    setExpandedCategoryId(categoryId)
  }

  const handleCategoryClose = () => {
    setExpandedCategoryId(null)
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const nextSearchQuery = searchInput.trim()
    const matchingCategory = findCategoryFromQuery(categories, nextSearchQuery)

    if (matchingCategory) {
      setStatus('loading')
      setPage(1)
      setSearchInput('')
      setSearchQuery('')
      setSelectedCategoryId(matchingCategory._id)
      return
    }

    if (nextSearchQuery !== searchQuery || page !== 1) {
      setStatus('loading')
    }
    setPage(1)
    setSearchQuery(nextSearchQuery)
  }

  const handleSearchInputChange = (event) => {
    const nextValue = event.target.value
    setSearchInput(nextValue)

    if (!nextValue.trim()) {
      if (searchQuery || page !== 1) {
        setStatus('loading')
      }
      setSearchQuery('')
      setPage(1)
    }
  }

  const handleSortChange = (event) => {
    if (event.target.value !== sort || page !== 1) {
      setStatus('loading')
    }
    setSort(event.target.value)
    setPage(1)
  }

  const handlePageChange = (nextPage) => {
    setStatus('loading')
    setPage(nextPage)
  }

  const handleRetry = async () => {
    setStatus('loading')

    try {
      const [categoryData, catalogData] = await loadCatalogData({
        q: searchQuery,
        categoryId: selectedCategoryId,
        sort,
        page,
      })
      setCategories(categoryData)
      setProducts(catalogData.items)
      setPagination(catalogData.pagination)
      setStatus(catalogData.items.length > 0 ? 'success' : 'empty')
    } catch {
      setStatus('error')
    }
  }

  const hasSearch = Boolean(searchQuery)

  return (
    <main className="page catalog-page">
      <header className="catalog-heading">
        <div>
          <p className="eyebrow">Bộ sưu tập</p>
          <h1>Hoa tươi</h1>
        </div>
        <p className="catalog-heading-description">Khám phá những bó hoa được tuyển chọn cho mọi dịp đặc biệt.</p>
      </header>

      <CategoryNavigation
        categories={categories}
        expandedCategoryId={expandedCategoryId}
        selectedCategoryId={selectedCategoryId}
        onSelect={handleCategorySelect}
        onOpen={handleCategoryOpen}
        onClose={handleCategoryClose}
      />

      <section className="catalog-controls" aria-label="Tìm kiếm và sắp xếp hoa">
        <form className="catalog-search" onSubmit={handleSearchSubmit}>
          <label htmlFor="catalog-search-input">Tìm hoa theo tên</label>
          <div className="catalog-search-fields">
            <input
              id="catalog-search-input"
              type="search"
              value={searchInput}
              onChange={handleSearchInputChange}
              placeholder="Nhập tên hoa"
            />
            <button type="submit" className="primary-button">Tìm kiếm</button>
          </div>
        </form>

        <div className="catalog-sort">
          <label htmlFor="catalog-sort">Sắp xếp theo giá</label>
          <select id="catalog-sort" value={sort} onChange={handleSortChange}>
            <option value="">Mặc định</option>
            <option value="price_asc">Giá từ thấp đến cao</option>
            <option value="price_desc">Giá từ cao đến thấp</option>
          </select>
        </div>
      </section>

      {status === 'success' && (
        <p className="catalog-result-count" aria-live="polite">
          {pagination?.totalItems ?? products.length} sản phẩm
          {searchQuery ? <> phù hợp với “{searchQuery}”</> : null}
        </p>
      )}

      {status === 'loading' && (
        <div className="state-panel" role="status" aria-live="polite">
          Đang tải catalog...
        </div>
      )}

      {status === 'empty' && (
        <div className="state-panel">
          <h2>
            {hasSearch
              ? 'Không tìm thấy hoa phù hợp'
              : selectedCategoryId
                ? 'Danh mục chưa có hoa khả dụng'
                : 'Chưa có hoa khả dụng'}
          </h2>
          <p>
            {hasSearch
              ? 'Thử một từ khóa khác để xem sản phẩm phù hợp.'
              : selectedCategoryId
                ? 'Thử chọn danh mục khác để xem thêm sản phẩm.'
                : 'Vui lòng quay lại sau để xem bộ sưu tập mới.'}
          </p>
          {!hasSearch && selectedCategoryId && (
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
        <>
          <section className="product-grid" aria-label="Danh sách hoa khả dụng">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </section>
          {pagination && pagination.totalPages > 1 && (
            <nav className="catalog-pagination" aria-label="Phân trang sản phẩm">
              <button
                type="button"
                className="catalog-secondary-button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Trang trước
              </button>
              <span aria-live="polite">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                className="catalog-secondary-button"
                disabled={page >= pagination.totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Trang tiếp
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}

export default CatalogPage

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { getCatalog, getCategories, getProductImageUrl } from '../services/productService'
import './HomePage.css'

const CATEGORY_LIMIT = 6
const FEATURED_LIMIT = 4
const NEW_ARRIVALS_LIMIT = 8
const HERO_IMAGE = getProductImageUrl('/uploads/Peony.jpg')
const STORY_IMAGE = getProductImageUrl('/uploads/BiNganHong.jpg')

const flattenCategories = (categories) => categories.flatMap((category) => [
  category,
  ...flattenCategories(category.children || []),
])

const getCategoryImage = (category, products) => {
  if (category.image) return category.image
  const categoryIds = new Set([
    String(category._id),
    ...(category.children || []).map((child) => String(child._id)),
  ])
  return products.find((product) => product.image && (
    categoryIds.has(String(product.category?._id))
    || categoryIds.has(String(product.category?.parentCategory?._id))
  ))?.image || ''
}

function ProductShelf({
  title,
  description,
  products,
  status,
  emptyMessage,
  onRetry,
  onAddToCart,
  addActionLabel,
  isAdding,
  id,
}) {
  return (
    <section className="home-section home-product-section" aria-labelledby={`${id}-title`} id={id}>
      <div className="home-section-heading">
        <div>
          <p className="home-eyebrow">Khám phá sản phẩm</p>
          <h2 id={`${id}-title`}>{title}</h2>
          <p className="home-section-description">{description}</p>
        </div>
        <Link className="home-text-link" to="/products">
          Xem tất cả <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {status === 'loading' && (
        <p className="home-section-state" role="status">Đang tải sản phẩm...</p>
      )}
      {status === 'empty' && (
        <p className="home-section-state">{emptyMessage}</p>
      )}
      {status === 'error' && (
        <div className="home-section-state home-section-error" role="alert">
          <p>Không thể tải sản phẩm</p>
          <button className="home-text-link" type="button" onClick={onRetry}>
            Thử tải lại sản phẩm
          </button>
        </div>
      )}
      {status === 'success' && products.length > 0 && (
        <div
          className="home-product-rail"
          role="group"
          aria-label={`${title}, cuộn ngang để xem thêm`}
          tabIndex={0}
        >
          {products.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onAddToCart={onAddToCart}
              addActionLabel={addActionLabel}
              isAdding={isAdding}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function HomePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isLoadingSession } = useAuth()
  const { addItem, clearError, isMutating } = useCart()
  const [categories, setCategories] = useState([])
  const [categoryStatus, setCategoryStatus] = useState('loading')
  const [products, setProducts] = useState([])
  const [productStatus, setProductStatus] = useState('loading')
  const [searchInput, setSearchInput] = useState('')
  const [cartNotice, setCartNotice] = useState(null)

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await getCategories())
      setCategoryStatus('success')
    } catch {
      setCategoryStatus('error')
    }
  }, [])

  const loadProducts = useCallback(async () => {
    try {
      const catalog = await getCatalog({
        sort: 'createdAt_desc',
        limit: NEW_ARRIVALS_LIMIT,
        page: 1,
      })
      const latestProducts = catalog.items.slice(0, NEW_ARRIVALS_LIMIT)
      setProducts(latestProducts)
      setProductStatus(latestProducts.length > 0 ? 'success' : 'empty')
    } catch {
      setProductStatus('error')
    }
  }, [])

  useEffect(() => {
    let ignore = false

    getCategories().then((data) => {
      if (ignore) return
      setCategories(data)
      setCategoryStatus('success')
    }).catch(() => {
      if (!ignore) setCategoryStatus('error')
    })

    getCatalog({
      sort: 'createdAt_desc',
      limit: NEW_ARRIVALS_LIMIT,
      page: 1,
    }).then((catalog) => {
      if (ignore) return
      const latestProducts = catalog.items.slice(0, NEW_ARRIVALS_LIMIT)
      setProducts(latestProducts)
      setProductStatus(latestProducts.length > 0 ? 'success' : 'empty')
    }).catch(() => {
      if (!ignore) setProductStatus('error')
    })

    return () => {
      ignore = true
    }
  }, [])

  const retryCategories = () => {
    setCategoryStatus('loading')
    loadCategories()
  }
  const retryProducts = () => {
    setProductStatus('loading')
    loadProducts()
  }

  const categoryCards = useMemo(
    () => flattenCategories(categories).slice(0, CATEGORY_LIMIT),
    [categories],
  )
  const featuredProducts = products.slice(0, FEATURED_LIMIT)
  const newArrivals = products.slice(0, NEW_ARRIVALS_LIMIT)
  const showAddToCart = !isLoadingSession && user?.role !== 'ADMIN'
  const addActionLabel = user?.role === 'CUSTOMER'
    ? 'Thêm vào giỏ'
    : 'Đăng nhập để mua'

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    const query = searchInput.trim()
    navigate(query ? `/products?q=${encodeURIComponent(query)}` : '/products')
  }

  const handleAddToCart = async (product) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname || '/' } })
      return
    }
    if (user.role !== 'CUSTOMER') return

    clearError()
    setCartNotice(null)
    try {
      await addItem({ productId: product._id, quantity: 1 })
      setCartNotice({ type: 'success', message: 'Đã thêm hoa vào giỏ hàng.' })
    } catch (error) {
      setCartNotice({
        type: 'error',
        message: error.response?.data?.message || 'Không thể thêm hoa vào giỏ hàng. Vui lòng thử lại.',
      })
    }
  }

  return (
    <>
      <main className="home-page">
        <section className="home-hero" aria-labelledby="home-hero-title">
          <img className="home-hero-image" src={HERO_IMAGE} alt="Bó hoa mẫu đơn màu hồng" />
          <div className="home-hero-content">
            <p className="home-eyebrow">Bloomify · Hoa cho những khoảnh khắc riêng</p>
            <h1 id="home-hero-title">Mỗi khoảnh khắc,<br />một sắc hoa</h1>
            <p className="home-hero-copy">
              Khám phá những bó hoa cho dịp bạn muốn lưu giữ.
            </p>
            <Link className="home-button home-button-light" to="/products">
              Khám phá hoa <span aria-hidden="true">↗</span>
            </Link>
            <form className="home-search" onSubmit={handleSearchSubmit} role="search">
              <label className="sr-only" htmlFor="home-search-input">Tìm hoa theo tên</label>
              <input
                id="home-search-input"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm hoa, bó hoa..."
              />
              <button type="submit" aria-label="Tìm kiếm hoa">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
              </button>
            </form>
          </div>
          <span className="home-hero-index" aria-hidden="true">01 / 01</span>
        </section>

        <section className="home-section home-category-section" id="categories" aria-labelledby="category-title">
          <div className="home-section-heading">
            <div>
              <p className="home-eyebrow">Tìm điều bạn đang tìm kiếm</p>
              <h2 id="category-title">Chọn hoa theo khoảnh khắc</h2>
            </div>
            <Link className="home-text-link" to="/products">
              Tất cả danh mục <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {categoryStatus === 'loading' && (
            <p className="home-section-state" role="status">Đang tải danh mục...</p>
          )}
          {categoryStatus === 'empty' && (
            <p className="home-section-state">Chưa có danh mục hoa.</p>
          )}
          {categoryStatus === 'error' && (
            <div className="home-section-state home-section-error" role="alert">
              <p>Không thể tải danh mục</p>
              <button className="home-text-link" type="button" onClick={retryCategories}>
                Thử tải lại danh mục
              </button>
            </div>
          )}
          {categoryStatus === 'success' && categoryCards.length > 0 && (
            <div className="home-category-grid">
              {categoryCards.map((category) => (
                <Link
                  className="home-category-card"
                  key={category._id}
                  to={`/products?categoryId=${encodeURIComponent(category._id)}`}
                  aria-label={`Xem danh mục ${category.name}`}
                >
                  <ProductImage
                    className="home-category-image"
                    src={getCategoryImage(category, products)}
                    alt={category.name}
                  />
                  <span>{category.name}</span>
                  <span className="home-category-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          )}
          {categoryStatus === 'success' && categoryCards.length === 0 && (
            <p className="home-section-state">Chưa có danh mục hoa.</p>
          )}
        </section>

        {cartNotice && (
          <p
            className={`home-cart-notice${cartNotice.type === 'error' ? ' is-error' : ''}`}
            role={cartNotice.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {cartNotice.message}
          </p>
        )}

        <ProductShelf
          id="featured"
          title="Lựa chọn nổi bật"
          description="Những sản phẩm mới nhất đang có tại Bloomify."
          products={featuredProducts}
          status={productStatus}
          emptyMessage="Chưa có sản phẩm nổi bật."
          onRetry={retryProducts}
          onAddToCart={showAddToCart ? handleAddToCart : undefined}
          addActionLabel={addActionLabel}
          isAdding={isMutating || isLoadingSession}
        />

        <section className="home-story-section" id="about" aria-labelledby="home-story-title">
          <div className="home-story-image-wrap">
            <img src={STORY_IMAGE} alt="Bó hoa hồng được gói giấy sáng màu" />
          </div>
          <div className="home-story-copy">
            <p className="home-eyebrow">Một chút sắc hoa</p>
            <h2 id="home-story-title">Một món quà nhỏ,<br />một khoảnh khắc riêng.</h2>
            <p>
              Mỗi người có một cách riêng để gửi lời chúc, lời cảm ơn hay đơn
              giản là một lời hỏi thăm. Hãy bắt đầu bằng sắc hoa bạn yêu thích.
            </p>
            <Link className="home-text-link" to="/products">
              Tìm bó hoa phù hợp <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>

        <ProductShelf
          id="new-arrivals"
          title="Hoa mới về"
          description="Khám phá những sản phẩm vừa được cập nhật."
          products={newArrivals}
          status={productStatus}
          emptyMessage="Chưa có hoa khả dụng."
          onRetry={retryProducts}
          onAddToCart={showAddToCart ? handleAddToCart : undefined}
          addActionLabel={addActionLabel}
          isAdding={isMutating || isLoadingSession}
        />

        <section className="home-cta-section" aria-labelledby="home-cta-title">
          <p className="home-eyebrow">Tìm sắc hoa của riêng bạn</p>
          <h2 id="home-cta-title">Để những khoảnh khắc<br />được nở hoa.</h2>
          <Link className="home-button home-button-dark" to="/products">
            Xem bộ sưu tập <span aria-hidden="true">↗</span>
          </Link>
        </section>
      </main>

      <footer className="home-footer" id="footer">
        <Link className="home-footer-brand" to="/">Bloomify</Link>
        <p>Hoa cho những khoảnh khắc riêng.</p>
        <nav className="home-footer-links" aria-label="Liên kết cuối trang">
          <Link to="/">Trang chủ</Link>
          <Link to="/products">Hoa tươi</Link>
          <Link to="/#about">Câu chuyện</Link>
        </nav>
        <small>© Bloomify</small>
      </footer>
    </>
  )
}

export default HomePage

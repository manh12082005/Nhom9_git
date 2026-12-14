import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'

const formatPrice = (price) => `${Number(price).toLocaleString('vi-VN')} đ`

function ProductCard({
  product,
  onAddToCart,
  addActionLabel = 'Thêm vào giỏ',
  isAdding = false,
}) {
  return (
    <article className="product-card">
      <Link
        className="product-card-link"
        to={`/products/${product._id}`}
        aria-label={`Xem chi tiết ${product.name}`}
      >
        <ProductImage
          className="product-card-image"
          src={product.image}
          alt={`Hoa ${product.name}`}
        />
        <div className="product-card-info">
          <h2>{product.name}</h2>
          <p className="product-price">{formatPrice(product.price)}</p>
        </div>
      </Link>
      {onAddToCart && (
        <button
          className="product-card-add"
          type="button"
          onClick={() => onAddToCart(product)}
          disabled={isAdding}
          aria-label={`${isAdding ? 'Đang thêm' : addActionLabel} ${product.name}`}
        >
          {isAdding ? 'Đang thêm...' : addActionLabel}
        </button>
      )}
    </article>
  )
}

export default ProductCard

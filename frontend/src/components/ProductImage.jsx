import { useState } from 'react'
import { getProductImageUrl } from '../services/productService'

function ProductImage({ src, alt, className = '' }) {
  const [hasError, setHasError] = useState(false)
  const imageUrl = getProductImageUrl(src)

  if (!imageUrl || hasError) {
    return (
      <div className={`product-image-fallback ${className}`} role="img" aria-label={alt}>
        <span aria-hidden="true">Bloomify</span>
      </div>
    )
  }

  return (
    <img
      className={className}
      src={imageUrl}
      alt={alt}
      onError={() => setHasError(true)}
    />
  )
}

export default ProductImage

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProductDetailPage from './ProductDetailPage'
import { getProductDetail } from '../services/productService'
import { AuthContext } from '../context/AuthContext'
import { CartContext } from '../context/CartContext'

vi.mock('../services/productService', async (importOriginal) => ({
  ...await importOriginal(),
  getProductDetail: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const renderDetail = ({ user = null } = {}) => {
  const cartContext = {
    addItem: vi.fn().mockResolvedValue(),
    isMutating: false,
    errorMessage: '',
    clearError: vi.fn(),
  }

  render(
    <AuthContext.Provider value={{ user, isLoadingSession: false }}>
      <CartContext.Provider value={cartContext}>
        <MemoryRouter initialEntries={['/products/product-1']}>
          <Routes>
            <Route path="/products/:id" element={<ProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthContext.Provider>,
  )

  return cartContext
}

describe('ProductDetailPage', () => {
  it('shows loading while detail is requested', () => {
    getProductDetail.mockReturnValue(new Promise(() => {}))
    renderDetail()
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải chi tiết hoa')
  })

  it('shows available product detail', async () => {
    getProductDetail.mockResolvedValue({
      _id: 'product-1',
      name: 'Red Rose Bouquet',
      description: 'A bouquet of red roses',
      price: 350000,
      image: '',
      category: { _id: 'category-1', name: 'Love Flowers' },
    })
    renderDetail()

    expect(await screen.findByRole('heading', { name: 'Red Rose Bouquet' })).toBeInTheDocument()
    expect(screen.getByText('A bouquet of red roses')).toBeInTheDocument()
    expect(screen.getByText('Love Flowers')).toBeInTheDocument()
  })

  it('lets an authenticated customer add the requested quantity to cart', async () => {
    getProductDetail.mockResolvedValue({
      _id: 'product-1',
      name: 'Red Rose Bouquet',
      description: 'A bouquet of red roses',
      price: 350000,
      image: '',
      category: { _id: 'category-1', name: 'Love Flowers' },
    })
    const cartContext = renderDetail({
      user: { id: 'customer-1', role: 'CUSTOMER' },
    })

    expect(await screen.findByRole('heading', { name: 'Red Rose Bouquet' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Số lượng'), {
      target: { value: '3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào giỏ' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Đã thêm hoa vào giỏ')
    expect(cartContext.addItem).toHaveBeenCalledWith({
      productId: 'product-1',
      quantity: 3,
    })
  })

  it('shows not-found for unavailable or missing product', async () => {
    getProductDetail.mockRejectedValue({ response: { status: 404 } })
    renderDetail()
    expect(await screen.findByRole('heading', { name: 'Không tìm thấy hoa' })).toBeInTheDocument()
  })

  it('shows error for system failures', async () => {
    getProductDetail.mockRejectedValue(new Error('Network error'))
    renderDetail()
    expect(await screen.findByText('Không thể tải chi tiết hoa')).toBeInTheDocument()
  })
})

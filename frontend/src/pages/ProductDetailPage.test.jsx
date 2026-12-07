import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProductDetailPage from './ProductDetailPage'
import { getProductDetail } from '../services/productService'

vi.mock('../services/productService', async (importOriginal) => ({
  ...await importOriginal(),
  getProductDetail: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const renderDetail = () => render(
  <MemoryRouter initialEntries={['/products/product-1']}>
    <Routes>
      <Route path="/products/:id" element={<ProductDetailPage />} />
    </Routes>
  </MemoryRouter>,
)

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

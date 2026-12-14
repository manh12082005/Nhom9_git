import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import HomePage from './HomePage'
import { getCatalog, getCategories } from '../services/productService'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

vi.mock('../services/productService', async (importOriginal) => ({
  ...await importOriginal(),
  getCatalog: vi.fn(),
  getCategories: vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/CartContext', () => ({ useCart: vi.fn() }))

const products = Array.from({ length: 9 }, (_, index) => ({
  _id: `product-${index + 1}`,
  name: `Hoa ${index + 1}`,
  price: 250000 + index,
  image: '',
  category: { _id: 'category-1', name: 'Danh mục 1' },
}))

const categories = Array.from({ length: 7 }, (_, index) => ({
  _id: `category-${index + 1}`,
  name: `Danh mục ${index + 1}`,
  image: '',
  description: '',
  children: [],
}))

const LoginTarget = () => {
  const location = useLocation()
  return <div data-testid="login-target">{JSON.stringify(location.state)}</div>
}

const renderHomepage = () => render(
  <MemoryRouter initialEntries={['/']}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginTarget />} />
      <Route path="/products" element={<div>Catalog</div>} />
      <Route path="/products/:id" element={<div>Product detail</div>} />
    </Routes>
  </MemoryRouter>,
)

beforeEach(() => {
  getCategories.mockResolvedValue(categories)
  getCatalog.mockResolvedValue({ items: products, pagination: {} })
  useAuth.mockReturnValue({ user: { role: 'CUSTOMER' }, isLoadingSession: false })
  useCart.mockReturnValue({
    addItem: vi.fn().mockResolvedValue({}),
    clearError: vi.fn(),
    isMutating: false,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('HomePage', () => {
  it('loads public categories and latest products within the agreed limits', async () => {
    renderHomepage()

    expect(await screen.findByRole('heading', { name: 'Hoa 8' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Hoa 9' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Xem danh mục/ })).toHaveLength(6)
    expect(getCatalog).toHaveBeenCalledWith({
      sort: 'createdAt_desc',
      limit: 8,
      page: 1,
    })
    expect(screen.getAllByRole('link', { name: /Xem chi tiết Hoa 1/ })[0]).toHaveAttribute(
      'href',
      '/products/product-1',
    )
  })

  it('adds products through Cart Context and confirms the result', async () => {
    const addItem = vi.fn().mockResolvedValue({})
    useCart.mockReturnValue({ addItem, clearError: vi.fn(), isMutating: false })
    renderHomepage()

    expect(useAuth.mock.results.at(-1).value.user.role).toBe('CUSTOMER')
    await screen.findAllByRole('heading', { name: 'Hoa 1' })
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toContain('Thêm vào giỏ Hoa 1')
    fireEvent.click(screen.getAllByRole('button', { name: 'Thêm vào giỏ Hoa 1' })[0])

    await waitFor(() => {
      expect(addItem).toHaveBeenCalledWith({ productId: 'product-1', quantity: 1 })
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Đã thêm hoa vào giỏ hàng.')
  })

  it('sends Visitors to login without creating a guest cart', async () => {
    useAuth.mockReturnValue({ user: null, isLoadingSession: false })
    const addItem = vi.fn()
    useCart.mockReturnValue({ addItem, clearError: vi.fn(), isMutating: false })
    renderHomepage()

    await screen.findAllByRole('heading', { name: 'Hoa 1' })
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng nhập để mua Hoa 1' })[0])

    expect(await screen.findByTestId('login-target')).toHaveTextContent('"from":"/"')
    expect(addItem).not.toHaveBeenCalled()
  })

  it('shows a retryable product error without hiding the rest of the homepage', async () => {
    getCatalog.mockRejectedValueOnce(new Error('Network error'))
    getCatalog.mockResolvedValueOnce({ items: [], pagination: {} })
    renderHomepage()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent('Không thể tải sản phẩm')
    fireEvent.click(screen.getAllByRole('button', { name: 'Thử tải lại sản phẩm' })[0])

    await waitFor(() => expect(getCatalog).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Chưa có hoa khả dụng.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Mỗi khoảnh khắc.*một sắc hoa/ })).toBeInTheDocument()
  })
})

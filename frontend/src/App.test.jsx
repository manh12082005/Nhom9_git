import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { getCatalog, getCategories } from './services/productService'
import { useAuth } from './context/AuthContext'
import { useAdminAuth } from './context/AdminAuthContext'
import { useCart } from './context/CartContext'

vi.mock('./context/AuthProvider', () => ({
  AuthProvider: ({ children }) => children,
}))
vi.mock('./context/AdminAuthProvider', () => ({
  AdminAuthProvider: ({ children }) => children,
}))
vi.mock('./context/CartProvider', () => ({
  CartProvider: ({ children }) => children,
}))
vi.mock('./context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('./context/AdminAuthContext', () => ({ useAdminAuth: vi.fn() }))
vi.mock('./context/CartContext', () => ({ useCart: vi.fn() }))
vi.mock('./services/productService', async (importOriginal) => ({
  ...await importOriginal(),
  getCatalog: vi.fn(),
  getCategories: vi.fn(),
}))

beforeEach(() => {
  getCatalog.mockResolvedValue({
    items: [],
    pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 },
  })
  getCategories.mockResolvedValue([])
  useAuth.mockReturnValue({ user: null, isLoadingSession: false })
  useAdminAuth.mockReturnValue({ user: null })
  useCart.mockReturnValue({
    cart: { totalQuantity: 0 },
    addItem: vi.fn(),
    clearError: vi.fn(),
    isMutating: false,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const renderApp = (initialEntry) => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <App />
  </MemoryRouter>,
)

describe('App customer routes', () => {
  it('renders the public Homepage at the root route', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { name: /Mỗi khoảnh khắc.*một sắc hoa/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tìm kiếm hoa' })).toHaveAttribute('href', '/products')
  })

  it('shows custom flower ordering after fresh flowers in the main navigation', async () => {
    renderApp('/')

    const navigation = screen.getByRole('navigation', { name: 'Điều hướng chính' })
    const links = within(navigation).getAllByRole('link')

    expect(links).toHaveLength(4)
    expect(links.map((link) => link.textContent.trim())).toEqual([
      'Trang chủ',
      'Hoa tươi',
      'Đặt hoa theo yêu cầu',
      'Theo dõi đơn hàng',
    ])
    expect(links[0]).toHaveAttribute('href', '/')
    expect(links[0]).toHaveClass('active')
    expect(links[1]).toHaveAttribute('href', '/products')
    expect(links[2]).toHaveAttribute('href', '/custom-flower-order')
    expect(links[3]).toHaveAttribute('href', '/orders')
  })

  it('requires a customer to sign in before opening order tracking', async () => {
    renderApp('/')

    fireEvent.click(screen.getByRole('link', { name: 'Theo dõi đơn hàng' }))

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
  })

  it('requires a customer to sign in before opening custom flower ordering', async () => {
    renderApp('/')

    fireEvent.click(screen.getByRole('link', { name: 'Đặt hoa theo yêu cầu' }))

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
  })

  it('shows the server cart quantity in the cart icon label', () => {
    useCart.mockReturnValueOnce({
      cart: { totalQuantity: 3 },
      addItem: vi.fn(),
      clearError: vi.fn(),
      isMutating: false,
    })

    renderApp('/')

    expect(screen.getByRole('link', { name: 'Giỏ hàng, 3 sản phẩm' })).toBeInTheDocument()
  })

  it('moves legacy Catalog query parameters to /products', async () => {
    renderApp('/?q=hoa%20hong&categoryId=category-1&sort=price_desc&page=2')

    await waitFor(() => {
      expect(getCatalog).toHaveBeenLastCalledWith({
        q: 'hoa hong',
        categoryId: 'category-1',
        sort: 'price_desc',
        page: 2,
      })
    })
    expect(await screen.findByRole('heading', { name: 'Hoa tươi' })).toBeInTheDocument()
  })
})

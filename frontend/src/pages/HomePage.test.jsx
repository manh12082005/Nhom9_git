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

const occasionNames = [
  'Lễ Tết',
  'Valentine',
  '20/11',
  'Sinh nhật',
  'Khai trương',
  'Chúc mừng',
]
const eventCategories = occasionNames.map((name, index) => ({
  _id: `occasion-${index + 1}`,
  name,
  image: '',
  description: '',
  children: [],
}))
const categories = [
  {
    _id: 'vase-flowers',
    name: 'Hoa thả bình',
    image: '',
    description: '',
    children: [],
  },
  {
    _id: 'finished-flowers',
    name: 'Hoa thành phẩm',
    image: '',
    description: '',
    children: [{ _id: 'bouquets', name: 'Bó hoa', image: '', children: [] }],
  },
  {
    _id: 'event-flowers',
    name: 'Hoa sự kiện',
    image: '',
    description: '',
    children: eventCategories,
  },
]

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
    const occasionLinks = screen.getAllByRole('link', { name: /Xem danh mục/ })
    expect(occasionLinks).toHaveLength(6)
    expect(occasionLinks.map((link) => link.getAttribute('aria-label'))).toEqual(
      occasionNames.map((name) => `Xem danh mục ${name}`),
    )
    expect(screen.getByRole('link', { name: 'Xem tất cả hoa sự kiện' })).toHaveAttribute(
      'href',
      '/products?categoryId=event-flowers',
    )
    expect(screen.getByRole('link', { name: 'Thiết kế bó hoa theo yêu cầu' }))
      .toHaveAttribute('href', '/custom-flower-order')
    expect(screen.queryByRole('link', { name: 'Xem danh mục Bó hoa' })).not.toBeInTheDocument()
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

  it('uses flower products from Hoa sự kiện as occasion card imagery', async () => {
    const eventProducts = eventCategories.map((category, index) => ({
      _id: `event-product-${index + 1}`,
      name: `Hoa dịp ${category.name}`,
      image: `/uploads/event-${index + 1}.jpg`,
      category: { _id: category._id, name: category.name },
    }))
    getCatalog.mockImplementation(({ categoryId }) => Promise.resolve({
      items: categoryId ? eventProducts : products,
      pagination: {},
    }))

    renderHomepage()

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Lễ Tết' })).toHaveAttribute(
        'src',
        expect.stringContaining('/uploads/event-1.jpg'),
      )
    })
    expect(getCatalog).toHaveBeenCalledWith({
      categoryId: 'event-flowers',
      sort: 'createdAt_desc',
      limit: 12,
      page: 1,
    })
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
    getCatalog.mockResolvedValueOnce({ items: [], pagination: {} })
    renderHomepage()

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent('Không thể tải sản phẩm')
    fireEvent.click(screen.getAllByRole('button', { name: 'Thử tải lại sản phẩm' })[0])

    await waitFor(() => expect(getCatalog).toHaveBeenCalledTimes(3))
    expect(await screen.findByText('Chưa có hoa khả dụng.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Mỗi khoảnh khắc.*một sắc hoa/ })).toBeInTheDocument()
  })
})

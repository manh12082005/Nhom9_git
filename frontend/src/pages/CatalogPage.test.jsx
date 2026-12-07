import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import CatalogPage from './CatalogPage'
import { getCatalog, getCategories } from '../services/productService'

vi.mock('../services/productService', async (importOriginal) => ({
  ...await importOriginal(),
  getCatalog: vi.fn(),
  getCategories: vi.fn(),
}))

beforeEach(() => {
  getCategories.mockResolvedValue([
    {
      _id: 'finished-flowers',
      name: 'Hoa thành phẩm',
      children: [{ _id: 'bouquets', name: 'Bó hoa', children: [] }],
    },
    {
      _id: 'event-flowers',
      name: 'Hoa sự kiện',
      children: [{ _id: 'birthday', name: 'Sinh nhật', children: [] }],
    },
  ])
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const renderCatalog = () => render(
  <MemoryRouter>
    <CatalogPage />
  </MemoryRouter>,
)

describe('CatalogPage', () => {
  it('shows loading while catalog is requested', () => {
    getCatalog.mockReturnValue(new Promise(() => {}))
    renderCatalog()
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải catalog')
  })

  it('shows available product content', async () => {
    getCatalog.mockResolvedValue([
      {
        _id: 'product-1',
        name: 'Red Rose Bouquet',
        price: 350000,
        image: '',
        category: { _id: 'category-1', name: 'Love Flowers' },
      },
    ])

    renderCatalog()

    expect(await screen.findByText('Red Rose Bouquet')).toBeInTheDocument()
    expect(screen.getByText('350.000 đ')).toBeInTheDocument()
  })

  it('loads products when a parent or child category is selected', async () => {
    getCatalog.mockResolvedValue([])
    renderCatalog()

    const finishedFlowersButton = await screen.findByRole('button', { name: 'Hoa thành phẩm' })
    fireEvent.click(finishedFlowersButton)
    await waitFor(() => {
      expect(getCatalog).toHaveBeenLastCalledWith('finished-flowers')
    })
    expect(screen.queryByRole('button', { name: 'Bó hoa' })).not.toBeInTheDocument()

    fireEvent.pointerEnter(finishedFlowersButton, { pointerType: 'mouse' })
    expect(await screen.findByRole('button', { name: 'Bó hoa' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bó hoa' }))
    await waitFor(() => {
      expect(getCatalog).toHaveBeenLastCalledWith('bouquets')
    })
  })

  it('opens child categories on hover, not when selecting the parent product group', async () => {
    getCatalog.mockResolvedValue([])
    renderCatalog()

    const finishedFlowersButton = await screen.findByRole('button', { name: 'Hoa thành phẩm' })
    expect(finishedFlowersButton).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.queryByRole('button', { name: 'Bó hoa' })).not.toBeInTheDocument()

    fireEvent.click(finishedFlowersButton)
    await waitFor(() => {
      expect(getCatalog).toHaveBeenLastCalledWith('finished-flowers')
    })
    expect(screen.queryByRole('button', { name: 'Bó hoa' })).not.toBeInTheDocument()

    fireEvent.pointerEnter(finishedFlowersButton, { pointerType: 'mouse' })

    expect(await screen.findByRole('button', { name: 'Bó hoa' })).toBeInTheDocument()
  })

  it('shows only the hovered parent category children', async () => {
    getCatalog.mockResolvedValue([])
    renderCatalog()

    const finishedFlowersButton = await screen.findByRole('button', { name: 'Hoa thành phẩm' })
    fireEvent.pointerEnter(finishedFlowersButton, { pointerType: 'mouse' })
    expect(await screen.findByRole('button', { name: 'Bó hoa' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sinh nhật' })).not.toBeInTheDocument()

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Hoa sự kiện' }), { pointerType: 'mouse' })
    expect(await screen.findByRole('button', { name: 'Sinh nhật' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bó hoa' })).not.toBeInTheDocument()
  })

  it('opens the child categories with the touch disclosure control', async () => {
    getCatalog.mockResolvedValue([])
    renderCatalog()

    const finishedFlowersButton = await screen.findByRole('button', { name: 'Hoa thành phẩm' })
    fireEvent.pointerEnter(finishedFlowersButton, { pointerType: 'touch' })
    expect(screen.queryByRole('button', { name: 'Bó hoa' })).not.toBeInTheDocument()

    const disclosure = screen.getByRole('button', { name: 'Mở danh mục con của Hoa thành phẩm' })
    fireEvent.pointerDown(disclosure, { pointerType: 'touch', pointerId: 1, isPrimary: true })
    fireEvent.click(disclosure)

    expect(await screen.findByRole('button', { name: 'Bó hoa' })).toBeInTheDocument()
    expect(disclosure).toHaveAttribute('aria-expanded', 'true')
  })

  it('shows empty state when no available products exist', async () => {
    getCatalog.mockResolvedValue([])
    renderCatalog()
    expect(await screen.findByText('Chưa có hoa khả dụng')).toBeInTheDocument()
  })

  it('shows error and retry action', async () => {
    getCatalog.mockRejectedValue(new Error('Network error'))
    renderCatalog()
    expect(await screen.findByText('Không thể tải catalog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
  })
})

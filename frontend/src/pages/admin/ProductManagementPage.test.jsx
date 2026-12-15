import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import ProductManagementPage from './ProductManagementPage'
import { createProduct, getAdminProducts } from '../../services/productService'
import { getActiveCategories } from '../../services/categoryService'

vi.mock('../../services/productService', () => ({
  createProduct: vi.fn(),
  getAdminProducts: vi.fn(),
  getProductImageUrl: vi.fn((path) => path),
  updateProduct: vi.fn(),
  updateProductAvailability: vi.fn(),
}))

vi.mock('../../services/categoryService', () => ({
  getActiveCategories: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('ProductManagementPage product type', () => {
  it('saves individual flower classification for custom bouquet selection', async () => {
    getAdminProducts.mockResolvedValue({ data: [], meta: { page: 1, totalPages: 1, total: 0 } })
    getActiveCategories.mockResolvedValue({
      data: [{ _id: 'category-1', name: 'Hoa lẻ', status: 'ACTIVE' }],
    })
    createProduct.mockResolvedValue({})
    const { container } = render(
      <MemoryRouter>
        <ProductManagementPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Thêm sản phẩm' }))
    await waitFor(() => {
      expect(screen.getByLabelText('Danh mục *').querySelector('option[value="category-1"]'))
        .toBeInTheDocument()
    })
    fireEvent.change(screen.getByLabelText('Tên sản phẩm *'), {
      target: { value: 'Hoa hồng đỏ' },
    })
    fireEvent.change(screen.getByLabelText('Loại sản phẩm *'), {
      target: { value: 'INDIVIDUAL_FLOWER' },
    })
    fireEvent.change(screen.getByLabelText('Danh mục *'), {
      target: { value: 'category-1' },
    })
    fireEvent.change(screen.getByLabelText('Giá (VND) *'), {
      target: { value: '25000' },
    })
    fireEvent.submit(container.querySelector('form'))

    await waitFor(() => {
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Hoa hồng đỏ',
        productType: 'INDIVIDUAL_FLOWER',
        category: 'category-1',
        price: 25000,
      }))
    })
  })
})

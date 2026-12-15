import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import CartPage from './CartPage'

afterEach(cleanup)

const roseItem = {
  productId: 'rose-1',
  product: {
    id: 'rose-1',
    name: 'Hoa hồng',
    image: '',
    price: 250000,
    status: 'Available',
  },
  isMissing: false,
  quantity: 2,
  reviewedPrice: 200000,
  lineSubtotal: 500000,
  requiresPriceReview: true,
}

const renderCart = (overrides = {}) => {
  const context = {
    cart: {
      items: [roseItem],
      totalQuantity: 2,
      subtotal: 500000,
      total: 500000,
      version: 3,
    },
    status: 'loaded',
    isMutating: false,
    errorMessage: '',
    refreshCart: vi.fn().mockResolvedValue(),
    updateItem: vi.fn().mockResolvedValue(),
    removeItem: vi.fn().mockResolvedValue(),
    confirmPrice: vi.fn().mockResolvedValue(),
    clearError: vi.fn(),
    ...overrides,
  }

  render(
    <MemoryRouter>
      <CartContext.Provider value={context}>
        <CartPage />
      </CartContext.Provider>
    </MemoryRouter>,
  )

  return context
}

describe('CartPage', () => {
  it('shows an empty cart and a catalog action', () => {
    renderCart({
      cart: {
        items: [],
        totalQuantity: 0,
        subtotal: 0,
        total: 0,
        version: 0,
      },
    })

    expect(screen.getByRole('heading', { name: 'Giỏ hàng đang trống' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Khám phá hoa' })).toHaveAttribute('href', '/')
  })

  it('shows price review state and keeps checkout unavailable', () => {
    renderCart()

    expect(screen.getByText(/Giá cần được xác nhận/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Xác nhận giá mới' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tiếp tục đặt hàng' })).toBeDisabled()
  })

  it('confirms the server-displayed current price using the cart version', async () => {
    const context = renderCart()
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận giá mới' }))

    await waitFor(() => {
      expect(context.confirmPrice).toHaveBeenCalledWith('rose-1', 3)
    })
  })

  it('labels unavailable flowers and prevents proceeding to checkout', () => {
    renderCart({
      cart: {
        items: [
          {
            ...roseItem,
            product: { ...roseItem.product, status: 'Unavailable' },
            requiresPriceReview: false,
          },
        ],
        totalQuantity: 2,
        subtotal: 500000,
        total: 500000,
        version: 3,
      },
    })

    expect(screen.getByText('Hiện không có sẵn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tiếp tục đặt hàng' })).toBeDisabled()
  })

  it('submits quantity updates with the latest cart version', async () => {
    const context = renderCart()
    fireEvent.change(screen.getByLabelText('Số lượng'), {
      target: { value: '3' },
    })
    fireEvent.submit(screen.getByLabelText('Số lượng').closest('form'))

    await waitFor(() => {
      expect(context.updateItem).toHaveBeenCalledWith('rose-1', {
        quantity: 3,
        version: 3,
      })
    })
  })

  it('automatically saves a changed quantity when the input loses focus', async () => {
    const context = renderCart()
    const quantityInput = screen.getByLabelText('Số lượng')
    fireEvent.change(quantityInput, { target: { value: '4' } })
    fireEvent.blur(quantityInput)

    await waitFor(() => {
      expect(context.updateItem).toHaveBeenCalledWith('rose-1', {
        quantity: 4,
        version: 3,
      })
    })
  })

  it('does not save invalid quantities or save when focusing the remove action', () => {
    const context = renderCart()
    const quantityInput = screen.getByLabelText('Số lượng')
    const removeButton = screen.getByRole('button', { name: 'Xóa' })
    fireEvent.change(quantityInput, { target: { value: '21' } })
    fireEvent.blur(quantityInput)

    fireEvent.change(quantityInput, { target: { value: '3' } })
    fireEvent.blur(quantityInput, { relatedTarget: removeButton })

    expect(context.updateItem).not.toHaveBeenCalled()
  })

  it('reloads cart after a stale mutation conflict', async () => {
    const context = renderCart({
      confirmPrice: vi.fn().mockRejectedValue({ response: { status: 409 } }),
    })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận giá mới' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Giỏ hàng đã được tải lại',
    )
    expect(context.refreshCart).toHaveBeenCalledOnce()
  })

  it('preserves a missing product line so the customer can remove it', () => {
    const missingItem = {
      ...roseItem,
      productId: 'deleted-product',
      product: null,
      isMissing: true,
      lineSubtotal: null,
    }
    const context = renderCart({
      cart: {
        items: [missingItem],
        totalQuantity: 2,
        subtotal: null,
        total: null,
        version: 5,
      },
    })

    expect(screen.getByText('Hoa không còn trong danh mục')).toBeInTheDocument()
    expect(screen.getAllByText('Chưa thể tính')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Tiếp tục đặt hàng' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Xóa' }))
    expect(context.removeItem).toHaveBeenCalledWith('deleted-product', 5)
  })

  it('shows load errors and supports retry', async () => {
    const context = renderCart({
      status: 'error',
      errorMessage: 'Không thể tải giỏ.',
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Không thể tải giỏ.')
    fireEvent.click(screen.getByRole('button', { name: 'Thử tải lại' }))
    await waitFor(() => expect(context.refreshCart).toHaveBeenCalledOnce())
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from './AuthContext'
import { useCart } from './CartContext'
import { CartProvider } from './CartProvider'
import { addCartItem, fetchCart } from '../services/cartService'

vi.mock('../services/cartService', () => ({
  addCartItem: vi.fn(),
  confirmCartItemPrice: vi.fn(),
  fetchCart: vi.fn(),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const createCart = (totalQuantity) => ({
  items: [],
  totalQuantity,
  subtotal: 0,
  total: 0,
  version: totalQuantity,
})

function CartConsumer() {
  const { cart, status, addItem } = useCart()

  return (
    <div>
      <p>count:{cart.totalQuantity}</p>
      <p>status:{status}</p>
      <button onClick={() => addItem({ productId: 'rose-1', quantity: 1 })}>
        add
      </button>
    </div>
  )
}

describe('CartProvider', () => {
  it('loads the signed-in customer cart and propagates successful mutations', async () => {
    fetchCart.mockResolvedValue(createCart(1))
    addCartItem.mockResolvedValue(createCart(2))

    render(
      <AuthContext.Provider
        value={{
          user: { id: 'customer-1', role: 'CUSTOMER' },
          isLoadingSession: false,
        }}
      >
        <CartProvider>
          <CartConsumer />
        </CartProvider>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('count:1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'add' }))
    expect(await screen.findByText('count:2')).toBeInTheDocument()
    expect(addCartItem).toHaveBeenCalledWith({
      productId: 'rose-1',
      quantity: 1,
    })
  })

  it('does not request a cart for visitors or admins', () => {
    render(
      <AuthContext.Provider
        value={{ user: null, isLoadingSession: false }}
      >
        <CartProvider>
          <CartConsumer />
        </CartProvider>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('count:0')).toBeInTheDocument()
    expect(fetchCart).not.toHaveBeenCalled()
  })

  it('does not expose the previous customer cart after switching accounts', async () => {
    fetchCart
      .mockResolvedValueOnce(createCart(7))
      .mockResolvedValueOnce(createCart(0))
    const { rerender } = render(
      <AuthContext.Provider
        value={{
          user: { id: 'customer-1', role: 'CUSTOMER' },
          isLoadingSession: false,
        }}
      >
        <CartProvider>
          <CartConsumer />
        </CartProvider>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('count:7')).toBeInTheDocument()
    rerender(
      <AuthContext.Provider
        value={{
          user: { id: 'customer-2', role: 'CUSTOMER' },
          isLoadingSession: false,
        }}
      >
        <CartProvider>
          <CartConsumer />
        </CartProvider>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('count:0')).toBeInTheDocument()
    expect(fetchCart).toHaveBeenCalledTimes(2)
  })
})

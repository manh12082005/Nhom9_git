import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import RevenueReportPage from './RevenueReportPage'
import { getAdminOrders, getAdminOrder } from '../../services/orderService'
import { getAdminCustomFlowerRequests } from '../../services/customFlowerRequestService'

vi.mock('../../services/orderService', () => ({
  getAdminOrders: vi.fn(),
  getAdminOrder: vi.fn(),
}))

vi.mock('../../services/customFlowerRequestService', () => ({
  getAdminCustomFlowerRequests: vi.fn(),
}))

describe('RevenueReportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAdminOrders.mockResolvedValue({
      data: [{
        _id: 'order-12345678',
        status: 'COMPLETED',
        totalAmount: 2700000,
        createdAt: '2026-12-15T08:00:00.000Z',
        user: { fullName: 'Nguyễn An' },
        items: [],
      }],
      meta: { page: 1, totalPages: 1, total: 1 },
    })
    getAdminOrder.mockResolvedValue({ data: { _id: 'order-12345678', status: 'COMPLETED', totalAmount: 2700000, items: [] } })
    getAdminCustomFlowerRequests.mockResolvedValue({
      items: [{
        id: 'request-1',
        requestCode: 'CFO-20261215-ABC123',
        status: 'COMPLETED',
        createdAt: '2026-12-15T08:00:00.000Z',
        customer: { fullName: 'Nguyễn Bình' },
        items: [{ unitPrice: 50000, quantity: 2 }],
      }],
      pagination: { page: 1, totalPages: 1, total: 1 },
    })
  })

  it('loads completed orders and completed custom flower requests together', async () => {
    render(<MemoryRouter><RevenueReportPage /></MemoryRouter>)

    expect(await screen.findByText('CFO-20261215-ABC123')).toBeInTheDocument()
    expect(screen.getByText(/2\.700\.000/)).toBeInTheDocument()
    expect(screen.getByText(/100\.000/)).toBeInTheDocument()
    expect(getAdminOrders).toHaveBeenCalledWith({ page: 1, limit: 10, status: 'COMPLETED' })
    expect(getAdminCustomFlowerRequests).toHaveBeenCalledWith({ page: 1, limit: 10, status: 'COMPLETED' })
  })

  it('opens details for a completed order', async () => {
    render(<MemoryRouter><RevenueReportPage /></MemoryRouter>)

    fireEvent.click(await screen.findByRole('button', { name: 'Xem chi tiết' }))

    expect(await screen.findByRole('dialog', { name: /12345678/ })).toBeInTheDocument()
    expect(getAdminOrder).toHaveBeenCalledWith('order-12345678')
  })
})

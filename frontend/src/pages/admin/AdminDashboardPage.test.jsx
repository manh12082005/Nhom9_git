import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboardPage from './AdminDashboardPage'
import { getAdminDashboard } from '../../services/dashboardService'

vi.mock('../../services/dashboardService', () => ({
  getAdminDashboard: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const renderDashboard = () => render(
  <MemoryRouter>
    <AdminDashboardPage />
  </MemoryRouter>,
)

describe('AdminDashboardPage custom flower queue', () => {
  it('shows the pending count and a link to the request queue', async () => {
    getAdminDashboard.mockResolvedValue({
      data: {
        products: { AVAILABLE: 7, UNAVAILABLE: 2 },
        orders: { PENDING: 4, CONFIRMED: 0, SHIPPING: 0, COMPLETED: 6, CANCELLED: 0 },
        customers: { ACTIVE: 8, INACTIVE: 1 },
        customFlowerRequests: { PENDING: 3 },
        revenue: { deliveredOrders: 1250000, completedCustomRequests: 420000, total: 1670000 },
      },
    })

    renderDashboard()

    expect(await screen.findByRole('heading', { name: 'Yêu cầu đặt hoa' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Doanh thu' })).toBeInTheDocument()
    expect(screen.getByText(/1\.250\.000/)).toBeInTheDocument()
    expect(screen.getByText(/420\.000/)).toBeInTheDocument()
    expect(screen.getByText(/1\.670\.000/)).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mở hàng đợi →' })).toHaveAttribute(
      'href',
      '/admin/custom-flower-requests',
    )
    expect(screen.getByRole('link', { name: 'Xem chi tiết →' })).toHaveAttribute(
      'href',
      '/admin/revenue',
    )
  })

  it('keeps existing dashboard metrics visible if the request count is unavailable', async () => {
    getAdminDashboard.mockResolvedValue({
      data: {
        products: { AVAILABLE: 7, UNAVAILABLE: 2 },
        orders: { PENDING: 4, CONFIRMED: 0, SHIPPING: 0, COMPLETED: 6, CANCELLED: 0 },
        customers: { ACTIVE: 8, INACTIVE: 1 },
        customFlowerRequests: { PENDING: null },
        revenue: { deliveredOrders: null, completedCustomRequests: null, total: null },
      },
    })

    renderDashboard()

    expect(await screen.findByText('Không tải được số yêu cầu chờ xử lý.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Đơn hàng' })).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByText('Không tải được đầy đủ thành phần doanh thu.')).toBeInTheDocument()
  })
})

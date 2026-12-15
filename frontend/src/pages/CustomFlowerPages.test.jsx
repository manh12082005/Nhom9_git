import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import CustomFlowerOrderPage from './CustomFlowerOrderPage'
import MyCustomRequestsPage from './MyCustomRequestsPage'
import CustomRequestDetailPage from './CustomRequestDetailPage'
import { getAdminCustomFlowerRequest, getAvailableFlowers, getMyCustomFlowerRequest, getMyCustomFlowerRequests, createCustomFlowerRequest, updateCustomFlowerRequestStatus } from '../services/customFlowerRequestService'

vi.mock('../services/customFlowerRequestService', () => ({
  createCustomFlowerRequest: vi.fn(),
  getAdminCustomFlowerRequest: vi.fn(),
  getAvailableFlowers: vi.fn(),
  getMyCustomFlowerRequest: vi.fn(),
  getMyCustomFlowerRequests: vi.fn(),
  updateCustomFlowerRequestStatus: vi.fn(),
}))

const flowers = [
  {
    productId: 'flower-rose',
    name: 'Hoa hồng đỏ',
    description: 'Hoa hồng tươi',
    image: '',
    unitPrice: 25000,
  },
  {
    productId: 'flower-lily',
    name: 'Hoa lily trắng',
    description: 'Hoa lily tươi',
    image: '',
    unitPrice: 35000,
  },
]

const request = {
  id: 'request-1',
  requestCode: 'CFO-20261214-A1B2C3',
  items: [{
    productId: 'flower-rose',
    productName: 'Hoa hồng đỏ',
    productImage: '',
    quantity: 2,
    unitPrice: 25000,
  }],
  note: 'Bó gọn giúp tôi',
  preferredDate: '2026-12-20T00:00:00.000Z',
  status: 'CONFIRMED',
  rejectionReason: '',
  createdAt: '2026-12-14T08:00:00.000Z',
  updatedAt: '2026-12-14T08:10:00.000Z',
}

const LocationProbe = () => {
  const location = useLocation()
  return <p data-testid="location">{location.pathname}</p>
}

const renderCustomerOrder = () => render(
  <MemoryRouter initialEntries={['/custom-flower-order']}>
    <Routes>
      <Route path="/custom-flower-order" element={<CustomFlowerOrderPage />} />
      <Route path="/custom-orders/:id" element={<LocationProbe />} />
    </Routes>
  </MemoryRouter>,
)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  getAvailableFlowers.mockResolvedValue({
    items: flowers,
    pagination: { page: 1, totalPages: 1 },
  })
})

describe('CustomFlowerOrderPage', () => {
  it('keeps one row per flower, allows quantity changes, and submits only trusted IDs and quantities', async () => {
    createCustomFlowerRequest.mockResolvedValue({ id: 'request-1' })
    renderCustomerOrder()

    fireEvent.click(await screen.findByRole('button', { name: 'Thêm Hoa hồng đỏ vào lựa chọn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tăng số lượng Hoa hồng đỏ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Thêm Hoa lily trắng vào lựa chọn' }))
    expect(screen.getByText('3 cành')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Ghi chú cho cửa hàng'), {
      target: { value: 'Bó gọn giúp tôi' },
    })
    fireEvent.change(screen.getByLabelText('Ngày mong muốn nhận hoa (không bắt buộc)'), {
      target: { value: '2026-12-20' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))

    await waitFor(() => {
      expect(createCustomFlowerRequest).toHaveBeenCalledWith({
        items: [
          { productId: 'flower-rose', quantity: 2 },
          { productId: 'flower-lily', quantity: 1 },
        ],
        note: 'Bó gọn giúp tôi',
        preferredDate: '2026-12-20',
        referenceImages: [],
      })
    })
    expect(await screen.findByTestId('location')).toHaveTextContent('/custom-orders/request-1')
  })

  it('removes only the selected flower and keeps the remaining choice', async () => {
    renderCustomerOrder()
    fireEvent.click(await screen.findByRole('button', { name: 'Thêm Hoa hồng đỏ vào lựa chọn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Thêm Hoa lily trắng vào lựa chọn' }))
    const selection = within(screen.getByRole('list'))

    fireEvent.click(screen.getByRole('button', { name: 'Xóa Hoa hồng đỏ khỏi lựa chọn' }))

    expect(selection.queryByText('Hoa hồng đỏ')).not.toBeInTheDocument()
    expect(selection.getByText('Hoa lily trắng')).toBeInTheDocument()
    expect(screen.getByText('1 cành')).toBeInTheDocument()
  })

  it('shows an empty catalog with a retry action when no eligible flowers are available', async () => {
    getAvailableFlowers.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, totalPages: 0 },
    })
    renderCustomerOrder()

    expect(await screen.findByText('Hiện chưa có hoa lẻ phù hợp. Vui lòng thử lại sau.'))
      .toBeInTheDocument()
  })
})

describe('Customer custom request pages', () => {
  it('shows owned request history and a detail link', async () => {
    getMyCustomFlowerRequests.mockResolvedValue({
      items: [request],
      pagination: { page: 1, totalPages: 1 },
    })
    render(
      <MemoryRouter>
        <MyCustomRequestsPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('CFO-20261214-A1B2C3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xem chi tiết' }))
      .toHaveAttribute('href', '/custom-orders/request-1')
  })

  it('shows request snapshot and current processing status', async () => {
    getMyCustomFlowerRequest.mockResolvedValue(request)
    render(
      <MemoryRouter initialEntries={['/custom-orders/request-1']}>
        <Routes>
          <Route path="/custom-orders/:id" element={<CustomRequestDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'CFO-20261214-A1B2C3' })).toBeInTheDocument()
    expect(screen.getByText('Cửa hàng đã xác nhận')).toBeInTheDocument()
    expect(screen.getByText('Hoa hồng đỏ')).toBeInTheDocument()
    expect(getMyCustomFlowerRequest).toHaveBeenCalledWith('request-1')
  })

  it('shows the shipping step in the customer request progress', async () => {
    getMyCustomFlowerRequest.mockResolvedValue({ ...request, status: 'SHIPPING' })
    render(
      <MemoryRouter initialEntries={['/custom-orders/request-1']}>
        <Routes>
          <Route path="/custom-orders/:id" element={<CustomRequestDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findAllByText('Đang giao')).toHaveLength(2)
    expect(screen.getByText('Cửa hàng đã xác nhận')).toBeInTheDocument()
    expect(screen.getByText('Đang chuẩn bị bó hoa')).toBeInTheDocument()
  })
})

describe('Admin custom request processing', () => {
  it('allows the next valid status transition', async () => {
    getAdminCustomFlowerRequest.mockResolvedValue({ ...request, status: 'PENDING' })
    updateCustomFlowerRequestStatus.mockResolvedValue({ ...request, status: 'CONFIRMED' })
    const { default: AdminCustomRequestDetailPage } = await import(
      './admin/AdminCustomRequestDetailPage'
    )
    render(
      <MemoryRouter initialEntries={['/admin/custom-flower-requests/request-1']}>
        <Routes>
          <Route path="/admin/custom-flower-requests/:id" element={<AdminCustomRequestDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận yêu cầu' }))

    await waitFor(() => {
      expect(updateCustomFlowerRequestStatus).toHaveBeenCalledWith(
        'request-1',
        { status: 'CONFIRMED' },
      )
    })
    expect(await screen.findByText('Đã cập nhật trạng thái yêu cầu.')).toBeInTheDocument()
  })

  it('lets Admin mark a prepared custom bouquet as shipping and then delivered', async () => {
    const { default: AdminCustomRequestDetailPage } = await import(
      './admin/AdminCustomRequestDetailPage'
    )
    getAdminCustomFlowerRequest.mockResolvedValue({ ...request, status: 'PREPARING' })
    updateCustomFlowerRequestStatus
      .mockResolvedValueOnce({ ...request, status: 'SHIPPING' })
      .mockResolvedValueOnce({ ...request, status: 'COMPLETED' })
    render(
      <MemoryRouter initialEntries={['/admin/custom-flower-requests/request-1']}>
        <Routes>
          <Route path="/admin/custom-flower-requests/:id" element={<AdminCustomRequestDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Chuyển sang đang giao' }))
    await waitFor(() => expect(updateCustomFlowerRequestStatus).toHaveBeenLastCalledWith(
      'request-1',
      { status: 'SHIPPING' },
    ))

    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận đã giao' }))
    await waitFor(() => expect(updateCustomFlowerRequestStatus).toHaveBeenLastCalledWith(
      'request-1',
      { status: 'COMPLETED' },
    ))
  })
})

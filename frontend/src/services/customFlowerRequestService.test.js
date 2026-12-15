import { afterEach, describe, expect, it, vi } from 'vitest'
import { unversionedApiClient } from './apiClient'
import { getAdminCustomFlowerRequests } from './customFlowerRequestService'

vi.mock('./apiClient', () => ({
  unversionedApiClient: { get: vi.fn() },
}))

afterEach(() => vi.clearAllMocks())

describe('getAdminCustomFlowerRequests', () => {
  it('omits the empty status filter for the all statuses view', async () => {
    unversionedApiClient.get.mockResolvedValue({
      data: { data: [], meta: { page: 1, total: 0, totalPages: 0 } },
    })

    await getAdminCustomFlowerRequests({
      page: 1,
      limit: 10,
      search: '',
      status: '',
    })

    expect(unversionedApiClient.get).toHaveBeenCalledWith(
      '/admin/custom-flower-requests',
      { params: { page: 1, limit: 10, search: '' } },
    )
  })

  it('preserves a selected status filter', async () => {
    unversionedApiClient.get.mockResolvedValue({
      data: { data: [], meta: { page: 1, total: 0, totalPages: 0 } },
    })

    await getAdminCustomFlowerRequests({ page: 1, status: 'PENDING' })

    expect(unversionedApiClient.get).toHaveBeenCalledWith(
      '/admin/custom-flower-requests',
      { params: { page: 1, status: 'PENDING' } },
    )
  })
})

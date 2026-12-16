import axios from 'axios'
import { unversionedApiClient } from './apiClient'

const API_ROOT = import.meta.env.VITE_API_URL
  || (import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/v1\/?$/, '')
    : 'http://localhost:5000')

const customerRequestClient = axios.create({
  baseURL: `${API_ROOT}/api/custom-flower-requests`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

const getList = async (request) => {
  const response = await request
  return {
    items: response.data.data,
    pagination: response.data.meta,
  }
}

const getItem = async (request) => {
  const response = await request
  return response.data.data
}

export async function getAvailableFlowers(params = {}) {
  return getList(customerRequestClient.get('/available-flowers', { params }))
}

export async function createCustomFlowerRequest(payload) {
  return getItem(customerRequestClient.post('/', payload))
}

export async function getMyCustomFlowerRequests(params = {}) {
  return getList(customerRequestClient.get('/my-requests', { params }))
}

export async function getMyCustomFlowerRequest(requestId) {
  return getItem(customerRequestClient.get(
    `/my-requests/${encodeURIComponent(requestId)}`,
  ))
}

export async function cancelMyCustomFlowerRequest(requestId) {
  return getItem(customerRequestClient.patch(
    `/my-requests/${encodeURIComponent(requestId)}/cancel`,
  ))
}

export async function confirmMyCustomFlowerRequestReceived(requestId) {
  return getItem(customerRequestClient.patch(
    `/my-requests/${encodeURIComponent(requestId)}/received`,
  ))
}

export async function getAdminCustomFlowerRequests(params = {}) {
  const normalizedParams = { ...params }
  if (!normalizedParams.status) delete normalizedParams.status
  return getList(unversionedApiClient.get('/admin/custom-flower-requests', {
    params: normalizedParams,
  }))
}

export async function getAdminCustomFlowerRequest(requestId) {
  return getItem(unversionedApiClient.get(
    `/admin/custom-flower-requests/${encodeURIComponent(requestId)}`,
  ))
}

export async function updateCustomFlowerRequestStatus(requestId, payload) {
  return getItem(unversionedApiClient.patch(
    `/admin/custom-flower-requests/${encodeURIComponent(requestId)}/status`,
    payload,
  ))
}

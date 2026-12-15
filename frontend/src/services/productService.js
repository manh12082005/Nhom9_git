import axios from 'axios'
import adminApiClient from './apiClient'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const catalogApiClient = axios.create({ baseURL: API_BASE_URL })

export async function getAdminProducts(params = {}) {
  return (await adminApiClient.get('/admin/products', { params })).data
}

export async function getAdminProduct(productId) {
  return (await adminApiClient.get(`/admin/products/${productId}`)).data
}

export async function createProduct(payload) {
  return (await adminApiClient.post('/admin/products', payload)).data
}

export async function updateProduct(productId, payload) {
  return (await adminApiClient.put(`/admin/products/${productId}`, payload)).data
}

export async function deleteProduct(productId) {
  return (await adminApiClient.delete(`/admin/products/${productId}`)).data
}

export async function updateProductAvailability(productId, availability) {
  return (await adminApiClient.patch(`/admin/products/${productId}/availability`, { availability })).data
}

export const getProductImageUrl = (imagePath) => {
  if (!imagePath) return ''
  try {
    return new URL(imagePath, API_BASE_URL).toString()
  } catch {
    return imagePath
  }
}

export async function getCatalog({ q, categoryId, sort, productType, isFeatured, page = 1, limit } = {}) {
  const params = { page }
  if (q) params.q = q
  if (categoryId) params.categoryId = categoryId
  if (sort) params.sort = sort
  if (productType) params.productType = productType
  if (isFeatured !== undefined) params.isFeatured = isFeatured
  if (limit) params.limit = limit
  return (await catalogApiClient.get('/api/products', { params })).data
}

export async function getCategories() {
  return (await catalogApiClient.get('/api/categories')).data
}

export async function getProductDetail(productId) {
  return (await catalogApiClient.get(`/api/products/${productId}`)).data
}

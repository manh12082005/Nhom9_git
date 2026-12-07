import apiClient from './apiClient'

export async function getAdminProducts(params = {}) {
  return (await apiClient.get('/admin/products', { params })).data
}

export async function getAdminProduct(productId) {
  return (await apiClient.get(`/admin/products/${productId}`)).data
}

export async function createProduct(payload) {
  return (await apiClient.post('/admin/products', payload)).data
}

export async function updateProduct(productId, payload) {
  return (await apiClient.put(`/admin/products/${productId}`, payload)).data
}

export async function updateProductAvailability(productId, availability) {
  return (await apiClient.patch(`/admin/products/${productId}/availability`, { availability })).data
}

export async function getPublicProducts(params = {}) {
  return (await apiClient.get('/products', { params })).data
}

export async function getPublicProduct(productId) {
  return (await apiClient.get(`/products/${productId}`)).data
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
})

export const getProductImageUrl = (imagePath) => {
  if (!imagePath) return ''

  try {
    return new URL(imagePath, API_BASE_URL).toString()
  } catch {
    return imagePath
  }
}

export const getCatalog = async ({ q, categoryId, sort, page = 1 } = {}) => {
  const params = { page }
  if (q) params.q = q
  if (categoryId) params.categoryId = categoryId
  if (sort) params.sort = sort

  const response = await apiClient.get('/api/products', {
    params,
  })
  return response.data
}

export const getCategories = async () => {
  const response = await apiClient.get('/api/categories')
  return response.data
}

export const getProductDetail = async (productId) => {
  const response = await apiClient.get(`/api/products/${productId}`)
  return response.data
}

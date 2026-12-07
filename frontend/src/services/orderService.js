import apiClient from './apiClient'

export async function getAdminOrders(params = {}) {
  return (await apiClient.get('/admin/orders', { params })).data
}

export async function getAdminOrder(orderId) {
  return (await apiClient.get(`/admin/orders/${orderId}`)).data
}

export async function updateOrderStatus(orderId, payload) {
  return (await apiClient.patch(`/admin/orders/${orderId}/status`, payload)).data
}

export async function cancelCustomerOrder(orderId, reason = '') {
  return (await apiClient.patch(`/orders/${orderId}/cancel`, { reason })).data
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const orderClient = axios.create({
  baseURL: `${API_BASE_URL}/api/orders`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function createOrder(payload, idempotencyKey) {
  const response = await orderClient.post("/", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return response.data;
}

export async function fetchOrders() {
  const response = await orderClient.get("/");
  return response.data;
}

export async function fetchOrder(orderId) {
  const response = await orderClient.get(`/${encodeURIComponent(orderId)}`);
  return response.data;
}

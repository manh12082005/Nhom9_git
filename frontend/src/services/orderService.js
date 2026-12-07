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

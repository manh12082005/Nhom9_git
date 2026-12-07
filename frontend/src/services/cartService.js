import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const cartClient = axios.create({
  baseURL: `${API_BASE_URL}/api/cart`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function fetchCart() {
  const response = await cartClient.get("/");
  return response.data;
}

export async function addCartItem({ productId, quantity }) {
  const response = await cartClient.post("/items", { productId, quantity });
  return response.data;
}

export async function updateCartItem(productId, { quantity, version }) {
  const response = await cartClient.patch(`/items/${productId}`, {
    quantity,
    version,
  });
  return response.data;
}

export async function removeCartItem(productId, version) {
  const response = await cartClient.delete(`/items/${productId}`, {
    data: { version },
  });
  return response.data;
}

export async function confirmCartItemPrice(productId, version) {
  const response = await cartClient.post(
    `/items/${productId}/confirm-price`,
    { version },
  );
  return response.data;
}

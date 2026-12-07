import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const authClient = axios.create({
  baseURL: `${API_BASE_URL}/api/auth`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Gửi yêu cầu đăng ký tài khoản Customer mới.
 * @param {{ fullName: string, email: string, password: string }} payload
 * @returns {Promise<{ message: string, user: { id: string, fullName: string, email: string, role: string } }>}
 */
export async function registerCustomer({ fullName, email, password }) {
  const response = await authClient.post("/register", {
    fullName,
    email,
    password,
  });

  return response.data;
}

/**
 * Đăng nhập bằng email và mật khẩu (cookie HttpOnly được server thiết lập).
 * @param {{ email: string, password: string }} payload
 * @returns {Promise<{ message: string, user: { id: string, fullName: string, email: string, role: string } }>}
 */
export async function loginUser({ email, password }) {
  const response = await authClient.post("/login", {
    email,
    password,
  });

  return response.data;
}

/**
 * Lấy thông tin phiên hiện tại từ cookie HttpOnly.
 * @returns {Promise<{ user: { id: string, fullName: string, email: string, role: string } }>}
 */
export async function fetchCurrentUser() {
  const response = await authClient.get("/me");
  return response.data;
}

/**
 * Đăng xuất và xóa cookie phiên phía server.
 * @returns {Promise<{ message: string }>}
 */
export async function logoutUser() {
  const response = await authClient.post("/logout");
  return response.data;
}

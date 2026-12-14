import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const accountClient = axios.create({
  baseURL: `${API_BASE_URL}/api/account`,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export async function fetchAccountProfile() {
  return (await accountClient.get("/profile")).data;
}

export async function updateAccountProfile({ fullName, phone, address }) {
  return (
    await accountClient.patch("/profile", { fullName, phone, address })
  ).data;
}

export async function changeAccountPassword({ currentPassword, newPassword }) {
  return (
    await accountClient.patch("/password", { currentPassword, newPassword })
  ).data;
}

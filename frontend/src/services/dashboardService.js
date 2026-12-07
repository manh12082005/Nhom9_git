import apiClient from './apiClient'

export async function getAdminDashboard() {
  return (await apiClient.get('/admin/dashboard')).data
}

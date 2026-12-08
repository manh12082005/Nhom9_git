import { useEffect, useMemo, useState } from 'react'
import { AdminAuthContext } from './AdminAuthContext'
import { getSessionUser, login as loginRequest, logout as clearSession } from '../services/adminAuthService'

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(getSessionUser)

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
      setUser(null)
    }
    window.addEventListener('bloomify:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('bloomify:unauthorized', handleUnauthorized)
  }, [])

  const value = useMemo(() => ({
    user,
    async login(credentials) {
      const response = await loginRequest(credentials)
      if (response.success && response.data?.user?.role === 'ADMIN') {
        setUser(response.data.user)
      } else {
        clearSession()
        setUser(null)
      }
      return response
    },
    logout() {
      clearSession()
      setUser(null)
    },
  }), [user])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

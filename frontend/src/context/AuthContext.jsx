import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getSessionUser, login as loginRequest, logout as clearSession } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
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

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

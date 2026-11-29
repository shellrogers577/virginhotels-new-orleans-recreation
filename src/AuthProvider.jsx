import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import { apiRequest } from './api.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [serviceError, setServiceError] = useState('')

  const refreshUser = useCallback(async () => {
    setServiceError('')
    try {
      const result = await apiRequest('/auth/me')
      setUser(result.user)
    } catch (error) {
      setUser(null)
      setServiceError(error.message)
      throw error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    apiRequest('/auth/me')
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (active) {
          setUser(null)
          setServiceError(error.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const login = useCallback(async (email, password, remember = false) => {
    setServiceError('')
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password, remember },
    })
    setUser(result.user)
    return result.user
  }, [])

  const register = useCallback(async (account) => {
    setServiceError('')
    return apiRequest('/auth/register', { method: 'POST', body: account })
  }, [])

  const logout = useCallback(async () => {
    await apiRequest('/auth/logout', { method: 'POST', body: {} })
    setUser(null)
  }, [])

  const verifyEmail = useCallback(async (token) => {
    const result = await apiRequest('/auth/verify-email', { method: 'POST', body: { token } })
    setUser(result.user)
    return result
  }, [])

  const resendVerification = useCallback((email) => (
    apiRequest('/auth/resend-verification', { method: 'POST', body: { email } })
  ), [])

  const requestPasswordReset = useCallback((email, returnTo) => (
    apiRequest('/auth/forgot-password', { method: 'POST', body: { email, returnTo } })
  ), [])

  const resetPassword = useCallback((token, password) => (
    apiRequest('/auth/reset-password', { method: 'POST', body: { token, password } })
  ), [])

  const value = useMemo(() => ({
    user,
    loading,
    serviceError,
    login,
    register,
    logout,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    resetPassword,
    refreshUser,
  }), [
    user,
    loading,
    serviceError,
    login,
    register,
    logout,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    resetPassword,
    refreshUser,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

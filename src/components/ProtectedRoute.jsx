import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { withReturnTo } from '../authNavigation.js'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="account-loading" role="status">Loading your account…</p>
  const returnTo = `${location.pathname}${location.search}`
  return user ? children : <Navigate to={withReturnTo('/login', returnTo)} replace />
}

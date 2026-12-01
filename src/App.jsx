import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './AuthProvider.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Reservations from './pages/Reservations.jsx'
import Rooms from './pages/Rooms.jsx'
import BookingConfirmation from './pages/BookingConfirmation.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import AccountRecovery from './pages/AccountRecovery.jsx'
import MyAccount from './pages/MyAccount.jsx'
import AdminPayments from './pages/AdminPayments.jsx'
import PaymentAdminVerification from './pages/PaymentAdminVerification.jsx'
import InformationPage from './pages/InformationPage.jsx'
import './styles/site.css'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <div className="site-shell">
          <a className="skip-link" href="#main">Skip to main content</a>
          <Header />
          <main id="main">
            <Routes>
              <Route path="/" element={<Navigate to="/new-orleans/reservations/" replace />} />
              <Route path="/new-orleans" element={<Navigate to="/new-orleans/" replace />} />
              <Route path="/new-orleans/" element={<InformationPage page="home" />} />
              <Route path="/new-orleans/reservations" element={<Reservations />} />
              <Route path="/new-orleans/reservations/rooms" element={<Rooms />} />
              <Route path="/new-orleans/reservations/confirmation" element={<BookingConfirmation />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<AccountRecovery mode="forgot" />} />
              <Route path="/reset-password" element={<AccountRecovery mode="reset" />} />
              <Route path="/verify-email" element={<AccountRecovery mode="verify" />} />
              <Route path="/verify-payment-admin" element={<PaymentAdminVerification />} />
              <Route path="/the-know/*" element={<InformationPage page="the-know" />} />
              <Route path="/privacy-policy" element={<InformationPage page="privacy-policy" />} />
              <Route path="/terms-and-conditions" element={<InformationPage page="terms-and-conditions" />} />
              <Route path="/accessibility" element={<InformationPage page="accessibility" />} />
              <Route path="/new-orleans/careers" element={<InformationPage page="careers" />} />
              <Route path="/new-orleans/app" element={<InformationPage page="app" />} />
              <Route
                path="/my-account"
                element={
                  <ProtectedRoute>
                    <MyAccount />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={
                  <ProtectedRoute>
                    <AdminPayments />
                  </ProtectedRoute>
                }
              />
              <Route path="/new-orleans/:page" element={<InformationPage />} />
              <Route path="*" element={<InformationPage page="not-found" />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App

import process from 'node:process'

export function isPaymentAdmin(email) {
  const paymentAdminEmails = (process.env.PAYMENT_ADMIN_EMAILS || '')
    .split(',')
    .map((adminEmail) => adminEmail.trim().toLowerCase())
  return paymentAdminEmails.includes(email?.trim().toLowerCase())
}

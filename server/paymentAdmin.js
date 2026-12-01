import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash, timingSafeEqual } from 'node:crypto'
import { rateLimit } from 'express-rate-limit'

export const PAYMENT_ADMIN_ACCESS_CODE_MIN_LENGTH = 24

export function isPaymentAdmin(email) {
  const paymentAdminEmails = (process.env.PAYMENT_ADMIN_EMAILS || '')
    .split(',')
    .map((adminEmail) => adminEmail.trim().toLowerCase())
  return paymentAdminEmails.includes(email?.trim().toLowerCase())
}

export function paymentAdminAccessCodeDigest() {
  const accessCode = process.env.PAYMENT_ADMIN_ACCESS_CODE || ''
  if (accessCode.length < PAYMENT_ADMIN_ACCESS_CODE_MIN_LENGTH) return null
  return createHash('sha256').update(accessCode).digest('hex')
}

export function matchesPaymentAdminAccessCode(accessCode, configuredDigest) {
  if (!configuredDigest) return false
  const accessCodeDigest = createHash('sha256').update(accessCode).digest()
  const expectedDigest = Buffer.from(configuredDigest, 'hex')
  return expectedDigest.length === accessCodeDigest.length
    && timingSafeEqual(accessCodeDigest, expectedDigest)
}

export function hasPaymentAdminAccess(email, userId, session, emailVerifiedAt) {
  if (!isPaymentAdmin(email)) return false
  if (emailVerifiedAt) return true

  const configuredDigest = paymentAdminAccessCodeDigest()
  const sessionDigest = session?.paymentAdminAccessCodeDigest
  if (!configuredDigest || typeof sessionDigest !== 'string' || !/^[a-f\d]{64}$/i.test(sessionDigest)) {
    return false
  }
  const sessionHash = Buffer.from(sessionDigest, 'hex')
  const configuredHash = Buffer.from(configuredDigest, 'hex')
  return String(session?.paymentAdminAccessVerifiedFor) === String(userId)
    && timingSafeEqual(sessionHash, configuredHash)
}

export const paymentAdminAccessRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many staff access attempts. Please wait and try again.' },
})

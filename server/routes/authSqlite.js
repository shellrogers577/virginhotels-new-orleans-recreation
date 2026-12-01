import { createHash, randomBytes } from 'node:crypto'
import process from 'node:process'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { sqlite } from '../sqlite.js'
import {
  hasPaymentAdminAccess,
  isPaymentAdmin,
  matchesPaymentAdminAccessCode,
  paymentAdminAccessCodeDigest,
  paymentAdminAccessRateLimit,
} from '../paymentAdmin.js'

const router = Router()
const paymentAdminTokenLifetime = 15 * 60 * 1000
const passwordSchema = z.string().min(8).max(128)
const paymentAdminAccessCodeSchema = z.object({ accessCode: z.string().min(1).max(256) })
const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().min(7).max(32),
  password: passwordSchema,
  returnTo: z.string().max(512).optional(),
})
const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1).max(128),
  remember: z.boolean().optional().default(false),
})

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function newToken() {
  return randomBytes(32).toString('base64url')
}

function publicUser(row, session) {
  const isPaymentAdminUser = hasPaymentAdminAccess(
    row.email,
    row.id,
    session,
    row.payment_admin_email_verified_at,
  )
  return {
    id: String(row.id),
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    emailVerified: Boolean(row.email_verified),
    isPaymentAdmin: isPaymentAdminUser,
    canVerifyPaymentAdminAccessCode: isPaymentAdmin(row.email) && !isPaymentAdminUser,
  }
}

function validationError(res, error) {
  return res.status(400).json({
    error: 'Check the information you entered.',
    fields: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  })
}

function safeReturnTo(value) {
  if (typeof value !== 'string') return undefined
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return undefined
  return value
}

function verificationUrl(token, returnTo) {
  const url = new URL('/verify-email', process.env.APP_ORIGIN || 'http://localhost:5177')
  url.searchParams.set('token', token)
  if (returnTo) url.searchParams.set('returnTo', returnTo)
  return url.toString()
}

function resetUrl(token, returnTo) {
  const url = new URL('/reset-password', process.env.APP_ORIGIN || 'http://localhost:5177')
  url.searchParams.set('token', token)
  if (returnTo) url.searchParams.set('returnTo', returnTo)
  return url.toString()
}

function regenerateSession(req, user, remember = false) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error)
      req.session.userId = String(user.id)
      req.session.sessionVersion = user.session_version
      req.session.cookie.maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : null
      req.session.save((saveError) => saveError ? reject(saveError) : resolve())
    })
  })
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const { firstName, lastName, email, phone, password } = parsed.data
  const existing = sqlite.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email)
  if (existing) return res.status(409).json({ error: 'An account with that email already exists.' })

  const passwordHash = await bcrypt.hash(password, 12)
  sqlite.prepare(`
    INSERT INTO users (
      first_name, last_name, email, phone, password_hash, email_verified
    ) VALUES (?, ?, ?, ?, ?, 1)
  `).run(firstName, lastName, email, phone, passwordHash)

  return res.status(201).json({ message: 'Your account is ready. Sign in to continue.' })
})

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(parsed.data.email)
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  }
  if (!user.email_verified) {
    sqlite.prepare(`
      UPDATE users SET email_verified = 1, verification_token_hash = NULL,
      verification_expires_at = NULL, verification_return_to = NULL,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(user.id)
    user.email_verified = 1
  }
  await regenerateSession(req, user, parsed.data.remember)
  return res.json({ user: publicUser(user, req.session) })
})

router.post('/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ error: 'Could not end the session. Please try again.' })
    res.clearCookie('vh.sid', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' })
    return res.json({ ok: true })
  })
})

router.get('/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null })
  const user = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.session.userId))
  if (!user || user.session_version !== req.session.sessionVersion) {
    req.session.destroy(() => {})
    return res.json({ user: null })
  }
  if (!user.email_verified) {
    sqlite.prepare(`
      UPDATE users SET email_verified = 1, verification_token_hash = NULL,
      verification_expires_at = NULL, verification_return_to = NULL,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(user.id)
    user.email_verified = 1
  }
  return res.json({ user: publicUser(user, req.session) })
})

router.post('/verify-email', async (req, res) => {
  const parsed = z.object({ token: z.string().min(40).max(100) }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const now = new Date().toISOString()
  const user = sqlite.prepare(`
    SELECT * FROM users
    WHERE verification_token_hash = ? AND verification_expires_at > ?
  `).get(hashToken(parsed.data.token), now)
  if (!user) return res.status(400).json({ error: 'This verification link is invalid or has expired.' })

  sqlite.prepare(`
    UPDATE users SET email_verified = 1, verification_token_hash = NULL,
    verification_expires_at = NULL, verification_return_to = NULL, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(user.id)
  const verified = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(user.id)
  await regenerateSession(req, verified)
  return res.json({ user: publicUser(verified, req.session), returnTo: user.verification_return_to || '/my-account' })
})

router.post('/resend-verification', (req, res) => {
  const parsed = z.object({ email: z.email().trim().toLowerCase() }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(parsed.data.email)
  if (!user || user.email_verified) {
    return res.json({ message: 'If that account needs verification, an email will be sent.' })
  }
  const token = newToken()
  sqlite.prepare(`
    UPDATE users SET verification_token_hash = ?, verification_expires_at = ?,
    verification_return_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(hashToken(token), new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), user.verification_return_to, user.id)
  return res.json({
    message: 'Verification link created.',
    verificationUrl: verificationUrl(token, user.verification_return_to),
  })
})

router.post('/verify-payment-admin-access-code', paymentAdminAccessRateLimit, (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to verify staff access.' })
  const parsed = paymentAdminAccessCodeSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.session.userId))
  if (!user || user.session_version !== req.session.sessionVersion) {
    return res.status(401).json({ error: 'Sign in to verify staff access.' })
  }
  if (!isPaymentAdmin(user.email)) return res.status(403).json({ error: 'This account is not eligible for staff access.' })

  const configuredDigest = paymentAdminAccessCodeDigest()
  if (!configuredDigest) {
    return res.status(503).json({ error: 'The staff access code is not configured correctly.' })
  }
  if (!matchesPaymentAdminAccessCode(parsed.data.accessCode, configuredDigest)) {
    return res.status(403).json({ error: 'The staff access code is incorrect.' })
  }

  req.session.paymentAdminAccessVerifiedFor = String(user.id)
  req.session.paymentAdminAccessCodeDigest = configuredDigest
  return res.json({ message: 'Staff access verified for this sign-in.' })
})

router.post('/request-payment-admin-verification', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to verify staff access.' })
  const user = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.session.userId))
  if (!user || user.session_version !== req.session.sessionVersion) {
    return res.status(401).json({ error: 'Sign in to verify staff access.' })
  }
  if (!isPaymentAdmin(user.email)) return res.status(403).json({ error: 'This account is not eligible for staff access.' })
  if (user.payment_admin_email_verified_at) return res.json({ message: 'Staff email access is already verified.' })

  const token = newToken()
  sqlite.prepare(`
    UPDATE users SET payment_admin_verification_token_hash = ?,
    payment_admin_verification_expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(hashToken(token), new Date(Date.now() + paymentAdminTokenLifetime).toISOString(), user.id)
  try {
    await req.app.locals.mailer.sendPaymentAdminVerificationEmail({
      email: user.email,
      firstName: user.first_name,
      token,
    })
  } catch (error) {
    sqlite.prepare(`
      UPDATE users SET payment_admin_verification_token_hash = NULL,
      payment_admin_verification_expires_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(user.id)
    console.error('Payment admin verification email failed:', error.message)
    return res.status(503).json({ error: 'We could not send the staff verification email. Please try again later.' })
  }
  return res.json({ message: `A staff verification link was sent to ${user.email}.` })
})

router.post('/verify-payment-admin', (req, res) => {
  const parsed = z.object({ token: z.string().min(40).max(100) }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare(`
    SELECT * FROM users
    WHERE payment_admin_verification_token_hash = ?
    AND payment_admin_verification_expires_at > ?
  `).get(hashToken(parsed.data.token), new Date().toISOString())
  if (!user || !isPaymentAdmin(user.email)) {
    return res.status(400).json({ error: 'This staff verification link is invalid or has expired.' })
  }
  sqlite.prepare(`
    UPDATE users SET payment_admin_email_verified_at = ?,
    payment_admin_verification_token_hash = NULL, payment_admin_verification_expires_at = NULL,
    updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(new Date().toISOString(), user.id)
  return res.json({ message: 'Staff email verified. Payment tools are now available.' })
})

router.post('/forgot-password', (req, res) => {
  const parsed = z.object({
    email: z.email().trim().toLowerCase(),
    returnTo: z.string().max(512).optional(),
  }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(parsed.data.email)
  if (!user) return res.json({ message: 'If an account exists for that email, reset instructions will be sent.' })

  const token = newToken()
  const safeReturn = safeReturnTo(parsed.data.returnTo)
  sqlite.prepare(`
    UPDATE users SET reset_token_hash = ?, reset_expires_at = ?, reset_return_to = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(hashToken(token), new Date(Date.now() + 60 * 60 * 1000).toISOString(), safeReturn || null, user.id)
  return res.json({
    message: 'Password reset link created.',
    resetUrl: resetUrl(token, safeReturn),
  })
})

router.post('/reset-password', async (req, res) => {
  const parsed = z.object({
    token: z.string().min(40).max(100),
    password: passwordSchema,
  }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = sqlite.prepare(`
    SELECT * FROM users WHERE reset_token_hash = ? AND reset_expires_at > ?
  `).get(hashToken(parsed.data.token), new Date().toISOString())
  if (!user) return res.status(400).json({ error: 'This reset link is invalid or has expired.' })

  sqlite.prepare(`
    UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_expires_at = NULL,
    reset_return_to = NULL, session_version = session_version + 1, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(await bcrypt.hash(parsed.data.password, 12), user.id)
  return res.json({
    message: 'Your password has been updated. Sign in with your new password.',
    returnTo: user.reset_return_to || '/login',
  })
})

export default router

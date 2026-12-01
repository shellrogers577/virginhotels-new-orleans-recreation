import { createHash, randomBytes } from 'node:crypto'
import process from 'node:process'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import User from '../models/User.js'
import {
  hasPaymentAdminAccess,
  isPaymentAdmin,
  matchesPaymentAdminAccessCode,
  paymentAdminAccessCodeDigest,
  paymentAdminAccessRateLimit,
} from '../paymentAdmin.js'

const router = Router()
const tokenLifetime = 24 * 60 * 60 * 1000
const resetLifetime = 60 * 60 * 1000
const paymentAdminTokenLifetime = 15 * 60 * 1000
const passwordSchema = z.string().min(8).max(128)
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
const emailSchema = z.object({ email: z.email().trim().toLowerCase() })
const emailWithReturnSchema = emailSchema.extend({ returnTo: z.string().max(512).optional() })
const paymentAdminAccessCodeSchema = z.object({ accessCode: z.string().min(1).max(256) })

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX || 8),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait and try again.' },
})

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function newToken() {
  return randomBytes(32).toString('base64url')
}

function publicUser(user, session) {
  const isPaymentAdminUser = hasPaymentAdminAccess(
    user.email,
    user.id,
    session,
    user.paymentAdminEmailVerifiedAt,
  )
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    emailVerified: user.emailVerified,
    isPaymentAdmin: isPaymentAdminUser,
    canVerifyPaymentAdminAccessCode: isPaymentAdmin(user.email) && !isPaymentAdminUser,
  }
}

function validationError(res, error) {
  return res.status(400).json({
    error: 'Check the information you entered.',
    fields: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  })
}

function safeReservationReturnTo(value) {
  if (typeof value !== 'string' || !value.startsWith('/new-orleans/reservations/confirmation')) {
    return undefined
  }
  if (value.startsWith('//') || value.includes('\\')) return undefined
  return value
}

function regenerateSession(req, user, remember = false) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error)
      req.session.userId = user.id
      req.session.sessionVersion = user.sessionVersion
      req.session.cookie.maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : null
      req.session.save((saveError) => saveError ? reject(saveError) : resolve())
    })
  })
}

async function sendVerification(user, mailer, returnTo) {
  const token = newToken()
  user.verificationTokenHash = hashToken(token)
  user.verificationExpiresAt = new Date(Date.now() + tokenLifetime)
  user.verificationReturnTo = safeReservationReturnTo(returnTo)
  await user.save()
  await mailer.sendVerificationEmail({
    email: user.email,
    firstName: user.firstName,
    token,
    returnTo: user.verificationReturnTo,
  })
}

router.post('/register', authRateLimit, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const { firstName, lastName, email, phone, password } = parsed.data

  if (await User.exists({ email })) return res.status(409).json({ error: 'An account with that email already exists.' })

  const user = new User({
    firstName,
    lastName,
    email,
    phone,
    passwordHash: await bcrypt.hash(password, 12),
    emailVerified: true,
  })

  try {
    await user.save()
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ error: 'An account with that email already exists.' })
    throw error
  }

  return res.status(201).json({ message: 'Your account is ready. Sign in to continue.' })
})

router.post('/login', authRateLimit, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = await User.findOne({ email: parsed.data.email }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  }
  if (!user.emailVerified) {
    user.emailVerified = true
    user.verificationTokenHash = undefined
    user.verificationExpiresAt = undefined
    user.verificationReturnTo = undefined
    await user.save()
  }

  await regenerateSession(req, user, parsed.data.remember)
  return res.json({ user: publicUser(user, req.session) })
})

router.post('/logout', async (req, res) => {
  if (!req.session) return res.json({ ok: true })
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ error: 'Could not end the session. Please try again.' })
    res.clearCookie('vh.sid', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' })
    return res.json({ ok: true })
  })
})

router.get('/me', async (req, res) => {
  if (!req.session.userId) return res.json({ user: null })
  const user = await User.findById(req.session.userId)
  if (!user || user.sessionVersion !== req.session.sessionVersion) {
    req.session.destroy(() => {})
    return res.json({ user: null })
  }
  if (!user.emailVerified) {
    user.emailVerified = true
    user.verificationTokenHash = undefined
    user.verificationExpiresAt = undefined
    user.verificationReturnTo = undefined
    await user.save()
  }
  return res.json({ user: publicUser(user, req.session) })
})

router.post('/verify-email', async (req, res) => {
  const parsed = z.object({ token: z.string().min(40).max(100) }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)

  const user = await User.findOne({
    verificationTokenHash: hashToken(parsed.data.token),
    verificationExpiresAt: { $gt: new Date() },
  }).select('+verificationTokenHash +verificationExpiresAt +verificationReturnTo')
  if (!user) return res.status(400).json({ error: 'This verification link is invalid or has expired.' })

  const returnTo = user.verificationReturnTo
  user.emailVerified = true
  user.verificationTokenHash = undefined
  user.verificationExpiresAt = undefined
  user.verificationReturnTo = undefined
  await user.save()
  await regenerateSession(req, user)
  return res.json({ user: publicUser(user, req.session), returnTo })
})

router.post('/resend-verification', authRateLimit, async (req, res) => {
  const parsed = emailSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = await User.findOne({ email: parsed.data.email })
  if (!user || user.emailVerified) {
    return res.json({ message: 'If that account needs verification, an email will be sent.' })
  }

  try {
    await sendVerification(user, req.app.locals.mailer, user.verificationReturnTo)
  } catch (error) {
    console.error('Verification email delivery failed:', error.message)
    return res.status(503).json({ error: 'We could not send the verification email. Please try again later.' })
  }
  return res.json({ message: 'If that account needs verification, an email will be sent.' })
})

router.post('/verify-payment-admin-access-code', paymentAdminAccessRateLimit, async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to verify staff access.' })
  const parsed = paymentAdminAccessCodeSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = await User.findById(req.session.userId)
  if (!user || user.sessionVersion !== req.session.sessionVersion) {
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

router.post('/request-payment-admin-verification', authRateLimit, async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to verify staff access.' })
  const user = await User.findById(req.session.userId)
  if (!user || user.sessionVersion !== req.session.sessionVersion) {
    return res.status(401).json({ error: 'Sign in to verify staff access.' })
  }
  if (!isPaymentAdmin(user.email)) return res.status(403).json({ error: 'This account is not eligible for staff access.' })
  if (user.paymentAdminEmailVerifiedAt) return res.json({ message: 'Staff email access is already verified.' })

  const token = newToken()
  user.paymentAdminVerificationTokenHash = hashToken(token)
  user.paymentAdminVerificationExpiresAt = new Date(Date.now() + paymentAdminTokenLifetime)
  await user.save()
  try {
    await req.app.locals.mailer.sendPaymentAdminVerificationEmail({
      email: user.email,
      firstName: user.firstName,
      token,
    })
  } catch (error) {
    user.paymentAdminVerificationTokenHash = undefined
    user.paymentAdminVerificationExpiresAt = undefined
    await user.save()
    console.error('Payment admin verification email failed:', error.message)
    return res.status(503).json({ error: 'We could not send the staff verification email. Please try again later.' })
  }
  return res.json({ message: `A staff verification link was sent to ${user.email}.` })
})

router.post('/verify-payment-admin', async (req, res) => {
  const parsed = z.object({ token: z.string().min(40).max(100) }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = await User.findOne({
    paymentAdminVerificationTokenHash: hashToken(parsed.data.token),
    paymentAdminVerificationExpiresAt: { $gt: new Date() },
  }).select('+paymentAdminVerificationTokenHash +paymentAdminVerificationExpiresAt')
  if (!user || !isPaymentAdmin(user.email)) {
    return res.status(400).json({ error: 'This staff verification link is invalid or has expired.' })
  }
  user.paymentAdminEmailVerifiedAt = new Date()
  user.paymentAdminVerificationTokenHash = undefined
  user.paymentAdminVerificationExpiresAt = undefined
  await user.save()
  return res.json({ message: 'Staff email verified. Payment tools are now available.' })
})

router.post('/forgot-password', authRateLimit, async (req, res) => {
  const parsed = emailWithReturnSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)
  const user = await User.findOne({ email: parsed.data.email })
  if (!user) return res.json({ message: 'If an account exists for that email, reset instructions will be sent.' })

  const token = newToken()
  user.resetTokenHash = hashToken(token)
  user.resetExpiresAt = new Date(Date.now() + resetLifetime)
  user.resetReturnTo = safeReservationReturnTo(parsed.data.returnTo)
  await user.save()
  try {
    await req.app.locals.mailer.sendPasswordResetEmail({
      email: user.email,
      firstName: user.firstName,
      token,
      returnTo: user.resetReturnTo,
    })
  } catch (error) {
    user.resetTokenHash = undefined
    user.resetExpiresAt = undefined
    user.resetReturnTo = undefined
    await user.save()
    console.error('Password reset email delivery failed:', error.message)
    return res.status(503).json({ error: 'Password reset email is temporarily unavailable. Please try again later.' })
  }
  return res.json({ message: 'If an account exists for that email, reset instructions will be sent.' })
})

router.post('/reset-password', async (req, res) => {
  const parsed = z.object({
    token: z.string().min(40).max(100),
    password: passwordSchema,
  }).safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)

  const user = await User.findOne({
    resetTokenHash: hashToken(parsed.data.token),
    resetExpiresAt: { $gt: new Date() },
  }).select('+resetTokenHash +resetExpiresAt +resetReturnTo')
  if (!user) return res.status(400).json({ error: 'This reset link is invalid or has expired.' })

  const returnTo = user.resetReturnTo
  user.passwordHash = await bcrypt.hash(parsed.data.password, 12)
  user.resetTokenHash = undefined
  user.resetExpiresAt = undefined
  user.resetReturnTo = undefined
  user.sessionVersion += 1
  await user.save()
  return res.json({ message: 'Your password has been updated. Sign in with your new password.', returnTo })
})

export default router

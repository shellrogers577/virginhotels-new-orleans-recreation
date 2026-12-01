import process from 'node:process'
import express from 'express'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { sendPasswordResetEmail, sendPaymentAdminVerificationEmail, sendVerificationEmail } from './email.js'
import mongoAuthRoutes from './routes/auth.js'
import mongoReservationRoutes from './routes/reservations.js'

const cookieName = 'vh.sid'

export function createApp({
  mailer,
  sessionStore,
  storage = 'mongo',
  authRoutes = mongoAuthRoutes,
  reservationRoutes = mongoReservationRoutes,
} = {}) {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET must be configured before starting the API.')
  if (!process.env.APP_ORIGIN) throw new Error('APP_ORIGIN must be configured before starting the API.')
  if (storage === 'mongo' && mongoose.connection.readyState !== 1) throw new Error('Connect MongoDB before creating the API app.')

  const app = express()
  app.disable('x-powered-by')
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1)

  app.use(helmet())
  app.use(express.json({ limit: '16kb' }))
  app.use(session({
    name: cookieName,
    secret: process.env.SESSION_SECRET,
    store: sessionStore || (storage === 'sqlite' ? undefined : MongoStore.create({
      client: mongoose.connection.getClient(),
      collectionName: 'sessions',
      ttl: 7 * 24 * 60 * 60,
      touchAfter: 24 * 60 * 60,
    })),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  }))

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    if (req.get('origin') !== process.env.APP_ORIGIN) {
      return res.status(403).json({ error: 'Request origin is not allowed.' })
    }
    return next()
  })

  app.locals.mailer = mailer || { sendVerificationEmail, sendPaymentAdminVerificationEmail, sendPasswordResetEmail }
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes)
  app.use('/api/reservations', reservationRoutes)
  app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' })
    }
    console.error('Unhandled API error:', error)
    return res.status(500).json({ error: 'The request could not be completed.' })
  })
  return app
}

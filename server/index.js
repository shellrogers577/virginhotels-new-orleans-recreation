import 'dotenv/config'
import process from 'node:process'
import mongoose from 'mongoose'
import { randomBytes } from 'node:crypto'
import { createApp } from './app.js'
import User from './models/User.js'
import Reservation from './models/Reservation.js'
import authSqliteRoutes from './routes/authSqlite.js'
import reservationSqliteRoutes from './routes/reservationsSqlite.js'
import './sqlite.js'

process.env.APP_ORIGIN ||= 'http://localhost:5177'
process.env.SESSION_SECRET ||= randomBytes(48).toString('base64url')

const useSqlite = !process.env.MONGODB_URI
if (!useSqlite && !process.env.MONGODB_DB) {
  throw new Error('MONGODB_DB is required when MONGODB_URI is configured.')
}

if (!useSqlite) {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB })
  await Promise.all([User.init(), Reservation.init()])
}

const app = createApp(useSqlite
  ? {
      storage: 'sqlite',
      authRoutes: authSqliteRoutes,
      reservationRoutes: reservationSqliteRoutes,
    }
  : { storage: 'mongo' })
const port = Number(process.env.API_PORT || 3001)
app.listen(port, () => {
  console.log(`Account and reservation-request API listening on http://localhost:${port}`)
})

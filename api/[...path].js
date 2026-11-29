import process from 'node:process'
import mongoose from 'mongoose'
import { createApp } from '../server/app.js'
import User from '../server/models/User.js'
import Reservation from '../server/models/Reservation.js'

let appPromise

async function getApp() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured before starting the API.')
  }
  if (!process.env.MONGODB_DB) {
    throw new Error('MONGODB_DB must be configured before starting the API.')
  }
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET must be configured before starting the API.')
  }
  if (!process.env.APP_ORIGIN) {
    throw new Error('APP_ORIGIN must be configured before starting the API.')
  }

  if (!appPromise) {
    appPromise = (async () => {
      await mongoose.connect(process.env.MONGODB_URI, {
        dbName: process.env.MONGODB_DB,
      })
      await Promise.all([User.init(), Reservation.init()])
      return createApp({ storage: 'mongo' })
    })().catch((error) => {
      appPromise = undefined
      throw error
    })
  }

  return appPromise
}

export default async function handler(request, response) {
  let app
  try {
    app = await getApp()
  } catch (error) {
    console.error('Failed to initialize the account API:', error)
    return response.status(503).json({
      error: 'The account service is unavailable. Check the API configuration and try again.',
    })
  }
  return app(request, response)
}

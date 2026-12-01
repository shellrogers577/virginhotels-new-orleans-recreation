import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { env } from 'node:process'
import session from 'express-session'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { createApp } from '../app.js'
import Reservation from '../models/Reservation.js'
import User from '../models/User.js'

let mongo
let app
let verificationTokens
let resetTokens
const origin = 'http://localhost:5173'

before(async () => {
  env.APP_ORIGIN = origin
  env.SESSION_SECRET = 'test-session-secret-with-sufficient-length'
  env.PAYMENT_ADMIN_EMAILS = 'radobeast719@gmail.com'
  env.PAYMENT_ADMIN_ACCESS_CODE = 'test-staff-access-code-long-enough-for-security'
  mongo = await MongoMemoryServer.create()
  await mongoose.connect(mongo.getUri())
  await Promise.all([User.init(), Reservation.init()])
  app = createApp({
    sessionStore: new session.MemoryStore(),
    mailer: {
      sendVerificationEmail: async ({ email, token }) => { verificationTokens.set(email, token) },
      sendPaymentAdminVerificationEmail: async () => {},
      sendPasswordResetEmail: async ({ email, token }) => { resetTokens.set(email, token) },
    },
  })
})

after(async () => {
  await mongoose.disconnect()
  if (mongo) await mongo.stop()
})

function post(agent, path, body) {
  return agent.post(path).set('Origin', origin).send(body)
}

function patch(agent, path, body) {
  return agent.patch(path).set('Origin', origin).send(body)
}

function futureDate(daysAhead) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + daysAhead)
  return date.toISOString().slice(0, 10)
}

test('registration without email verification, login, logout, reset, and reservation ownership', async () => {
  verificationTokens = new Map()
  resetTokens = new Map()
  const first = request.agent(app)
  const second = request.agent(app)
  const signup = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.test',
    phone: '303-555-0101',
    password: 'a-strong-password',
  }

  const registered = await post(first, '/api/auth/register', signup)
  assert.equal(registered.status, 201)
  assert.equal(verificationTokens.get(signup.email), undefined)

  const storedUser = await User.findOne({ email: signup.email }).select('+passwordHash')
  assert.equal(storedUser.emailVerified, true)
  assert.ok(await bcrypt.compare(signup.password, storedUser.passwordHash))
  assert.notEqual(storedUser.passwordHash, signup.password)

  const duplicate = await post(first, '/api/auth/register', signup)
  assert.equal(duplicate.status, 409)

  const loggedIn = await post(first, '/api/auth/login', {
    email: signup.email,
    password: signup.password,
  })
  assert.equal(loggedIn.status, 200)
  assert.equal(loggedIn.body.user.emailVerified, true)

  await post(first, '/api/auth/logout', {}).expect(200)
  const loggedOut = await first.get('/api/auth/me')
  assert.equal(loggedOut.body.user, null)

  const loggedInAgain = await post(first, '/api/auth/login', {
    email: signup.email,
    password: signup.password,
  })
  assert.equal(loggedInAgain.status, 200)

  const reservationResponse = await post(first, '/api/reservations', {
    roomId: 'chamber-king',
    checkIn: futureDate(5),
    checkOut: futureDate(7),
    adults: 2,
    children: 0,
    rooms: 1,
  })
  assert.equal(reservationResponse.status, 201)
  const reservationId = reservationResponse.body.reservation.id
  const savedReservation = await Reservation.findById(reservationId)
  assert.equal(String(savedReservation.userId), String(storedUser._id))

  assert.equal(reservationResponse.body.reservation.paymentStatus, 'awaiting_payment')

  const listed = await first.get('/api/reservations')
  assert.equal(listed.body.reservations.length, 1)
  assert.equal(listed.body.reservations[0].id, reservationId)
  assert.equal(listed.body.reservations[0].paymentStatus, 'awaiting_payment')

  const secondSignup = { ...signup, firstName: 'Grace', email: 'grace@example.test' }
  await post(second, '/api/auth/register', secondSignup).expect(201)
  await post(second, '/api/auth/login', {
    email: secondSignup.email,
    password: secondSignup.password,
  }).expect(200)
  assert.equal((await second.get('/api/reservations')).body.reservations.length, 0)
  await second.get(`/api/reservations/${reservationId}`).expect(404)
  await patch(first, `/api/reservations/${reservationId}/payment`, {
    action: 'record-offline-payment',
    confirmReceived: true,
  }).expect(403)

  const adminSignup = { ...signup, firstName: 'Payment', lastName: 'Admin', email: 'radobeast719@gmail.com' }
  const admin = request.agent(app)
  await post(admin, '/api/auth/register', adminSignup).expect(201)
  const adminLogin = await post(admin, '/api/auth/login', {
    email: adminSignup.email,
    password: adminSignup.password,
  })
  assert.equal(adminLogin.body.user.isPaymentAdmin, false)
  assert.equal(adminLogin.body.user.canVerifyPaymentAdminAccessCode, true)
  await admin.get('/api/reservations/admin').expect(403)
  await post(first, '/api/auth/verify-payment-admin-access-code', {
    accessCode: env.PAYMENT_ADMIN_ACCESS_CODE,
  }).expect(403)
  await post(admin, '/api/auth/verify-payment-admin-access-code', {
    accessCode: 'incorrect-access-code',
  }).expect(403)
  const accessCodeVerified = await post(admin, '/api/auth/verify-payment-admin-access-code', {
    accessCode: env.PAYMENT_ADMIN_ACCESS_CODE,
  })
  assert.equal(accessCodeVerified.status, 200)
  const refreshedAdmin = await admin.get('/api/auth/me')
  assert.equal(refreshedAdmin.body.user.isPaymentAdmin, true)
  assert.equal(refreshedAdmin.body.user.canVerifyPaymentAdminAccessCode, false)
  const adminList = await admin.get('/api/reservations/admin')
  assert.equal(adminList.status, 200)
  assert.equal(adminList.body.reservations.length, 1)

  await patch(admin, `/api/reservations/${reservationId}/payment`, {
    action: 'record-offline-payment',
  }).expect(400)
  const paymentRecorded = await patch(admin, `/api/reservations/${reservationId}/payment`, {
    action: 'record-offline-payment',
    confirmReceived: true,
  })
  assert.equal(paymentRecorded.status, 200)
  assert.equal(paymentRecorded.body.reservation.paymentStatus, 'paid')
  assert.equal(paymentRecorded.body.reservation.paymentMethod, 'offline')
  assert.equal(paymentRecorded.body.reservation.paymentRecordedBy, adminSignup.email)
  assert.ok(paymentRecorded.body.reservation.paidAt)
  await patch(admin, `/api/reservations/${reservationId}/payment`, {
    action: 'record-offline-payment',
    confirmReceived: true,
  }).expect(409)

  await post(admin, '/api/auth/logout', {}).expect(200)
  const relogin = await post(admin, '/api/auth/login', {
    email: adminSignup.email,
    password: adminSignup.password,
  })
  assert.equal(relogin.body.user.isPaymentAdmin, false)
  await admin.get('/api/reservations/admin').expect(403)

  const legacyPassword = 'legacy-strong-password'
  await User.create({
    firstName: 'Legacy',
    lastName: 'Account',
    email: 'legacy@example.test',
    phone: '303-555-0102',
    passwordHash: await bcrypt.hash(legacyPassword, 12),
    emailVerified: false,
  })
  const legacy = request.agent(app)
  const legacyLogin = await post(legacy, '/api/auth/login', {
    email: 'legacy@example.test',
    password: legacyPassword,
  })
  assert.equal(legacyLogin.status, 200)
  assert.equal(legacyLogin.body.user.emailVerified, true)

  await post(first, '/api/auth/forgot-password', { email: signup.email }).expect(200)
  const reset = await post(first, '/api/auth/reset-password', {
    token: resetTokens.get(signup.email),
    password: 'another-strong-password',
  })
  assert.equal(reset.status, 200)
  await post(first, '/api/auth/login', {
    email: signup.email,
    password: 'another-strong-password',
  }).expect(200)
})

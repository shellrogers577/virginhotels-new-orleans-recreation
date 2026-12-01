import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Reservation from '../models/Reservation.js'
import User from '../models/User.js'
import { hasPaymentAdminAccess } from '../paymentAdmin.js'

const router = Router()
const rates = {
  'chamber-king': 229,
  'chamber-double': 249,
  'grand-chamber-suite': 359,
}

const requestSchema = z.object({
  roomId: z.enum(['chamber-king', 'chamber-double', 'grand-chamber-suite']),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adults: z.number().int().min(1).max(8),
  children: z.number().int().min(0).max(8),
  rooms: z.number().int().min(1).max(5),
})

function isCalendarDate(value) {
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function reservationView(reservation) {
  return {
    id: reservation.id,
    roomId: reservation.roomId,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    adults: reservation.adults,
    children: reservation.children,
    rooms: reservation.rooms,
    nightlyRate: reservation.nightlyRate,
    estimatedTotal: reservation.estimatedTotal,
    status: reservation.status,
    paymentStatus: reservation.paymentStatus,
    paymentMethod: reservation.paymentMethod || null,
    paidAt: reservation.paidAt || null,
    createdAt: reservation.createdAt,
  }
}

async function requireSignedInUser(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to manage reservation requests.' })
  const user = await User.findById(req.session.userId)
  if (!user || user.sessionVersion !== req.session.sessionVersion) {
    req.session.destroy(() => {})
    return res.status(401).json({ error: 'Sign in to manage reservation requests.' })
  }
  req.user = user
  return next()
}

function requirePaymentAdmin(req, res, next) {
  if (!hasPaymentAdminAccess(
    req.user.email,
    req.user.id,
    req.session,
    req.user.paymentAdminEmailVerifiedAt,
  )) {
    return res.status(403).json({ error: 'You are not allowed to manage payments.' })
  }
  return next()
}

router.use(requireSignedInUser)

router.get('/admin', requirePaymentAdmin, async (req, res) => {
  const reservations = await Reservation.find({})
    .populate('userId', 'firstName lastName email')
    .sort({ createdAt: -1 })
  return res.json({
    reservations: reservations.map((reservation) => ({
      ...reservationView(reservation),
      paymentRecordedBy: reservation.paidBy || null,
      guest: reservation.userId
        ? {
            firstName: reservation.userId.firstName,
            lastName: reservation.userId.lastName,
            email: reservation.userId.email,
          }
        : null,
    })),
  })
})

router.patch('/:id/payment', requirePaymentAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Reservation request not found.' })
  const parsed = z.object({
    action: z.literal('record-offline-payment'),
    confirmReceived: z.literal(true),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Confirm that the offline payment was actually received.' })

  const reservation = await Reservation.findOneAndUpdate({
    _id: req.params.id,
    status: 'requested',
    paymentStatus: 'awaiting_payment',
  }, {
    $set: {
      paymentStatus: 'paid',
      paymentMethod: 'offline',
      paidAt: new Date(),
      paidBy: req.user.email,
    },
  }, { new: true, runValidators: true })
  if (!reservation) {
    const existing = await Reservation.findById(req.params.id)
    if (!existing) return res.status(404).json({ error: 'Reservation request not found.' })
    if (existing.status === 'cancelled') return res.status(409).json({ error: 'A cancelled request cannot be marked paid.' })
    return res.status(409).json({ error: 'This request is already marked paid.' })
  }
  return res.json({
    reservation: {
      ...reservationView(reservation),
      paymentRecordedBy: reservation.paidBy,
    },
  })
})

router.get('/', async (req, res) => {
  const reservations = await Reservation.find({ userId: req.user._id }).sort({ createdAt: -1 })
  return res.json({ reservations: reservations.map(reservationView) })
})

router.post('/', async (req, res) => {
  const parsed = requestSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Check the booking details.',
      fields: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    })
  }
  const { checkIn, checkOut, roomId, adults, children, rooms } = parsed.data
  const today = new Date().toISOString().slice(0, 10)
  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut) || checkIn < today || checkOut <= checkIn) {
    return res.status(400).json({ error: 'Choose valid dates with check-out after check-in.' })
  }
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00.000Z`) - Date.parse(`${checkIn}T00:00:00.000Z`)) / 86400000)
  if (nights > 365) return res.status(400).json({ error: 'A stay cannot be longer than 365 nights.' })

  const nightlyRate = rates[roomId]
  const reservation = await Reservation.create({
    userId: req.user._id,
    roomId,
    checkIn,
    checkOut,
    adults,
    children,
    rooms,
    nightlyRate,
    estimatedTotal: nightlyRate * nights * rooms,
    status: 'requested',
  })

  return res.status(201).json({ reservation: reservationView(reservation) })
})

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Reservation request not found.' })
  const reservation = await Reservation.findOne({ _id: req.params.id, userId: req.user._id })
  if (!reservation) return res.status(404).json({ error: 'Reservation request not found.' })
  return res.json({ reservation: reservationView(reservation) })
})

router.patch('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Reservation request not found.' })
  const parsed = z.object({ action: z.literal('cancel') }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Unsupported reservation action.' })

  const reservation = await Reservation.findOne({ _id: req.params.id, userId: req.user._id })
  if (!reservation) return res.status(404).json({ error: 'Reservation request not found.' })
  reservation.status = 'cancelled'
  await reservation.save()
  return res.json({ reservation: reservationView(reservation) })
})

export default router

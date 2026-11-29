import { Router } from 'express'
import { z } from 'zod'
import { sqlite } from '../sqlite.js'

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

function view(row) {
  return {
    id: String(row.id),
    roomId: row.room_id,
    checkIn: row.check_in,
    checkOut: row.check_out,
    adults: row.adults,
    children: row.children,
    rooms: row.rooms,
    nightlyRate: row.nightly_rate,
    estimatedTotal: row.estimated_total,
    status: row.status,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
  }
}

router.use((req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Sign in to manage reservation requests.' })
  const user = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(Number(req.session.userId))
  if (!user || !user.email_verified || user.session_version !== req.session.sessionVersion) {
    req.session.destroy(() => {})
    return res.status(401).json({ error: 'Sign in to manage reservation requests.' })
  }
  req.user = user
  return next()
})

router.get('/', (req, res) => {
  const rows = sqlite.prepare('SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id)
  return res.json({ reservations: rows.map(view) })
})

router.post('/', (req, res) => {
  const parsed = requestSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({
    error: 'Check the booking details.',
    fields: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  })
  const { roomId, checkIn, checkOut, adults, children, rooms } = parsed.data
  const today = new Date().toISOString().slice(0, 10)
  if (checkIn < today || checkOut <= checkIn) return res.status(400).json({ error: 'Choose valid dates with check-out after check-in.' })
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000)
  if (nights > 365) return res.status(400).json({ error: 'A stay cannot be longer than 365 nights.' })
  const result = sqlite.prepare(`
    INSERT INTO reservations (
      user_id, room_id, check_in, check_out, adults, children, rooms, nightly_rate, estimated_total, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')
  `).run(req.user.id, roomId, checkIn, checkOut, adults, children, rooms, rates[roomId], rates[roomId] * nights * rooms)
  const reservation = sqlite.prepare('SELECT * FROM reservations WHERE id = ?').get(Number(result.lastInsertRowid))
  return res.status(201).json({ reservation: view(reservation) })
})

router.get('/:id', (req, res) => {
  const row = sqlite.prepare('SELECT * FROM reservations WHERE id = ? AND user_id = ?')
    .get(Number(req.params.id), req.user.id)
  if (!row) return res.status(404).json({ error: 'Reservation request not found.' })
  return res.json({ reservation: view(row) })
})

router.patch('/:id', (req, res) => {
  const parsed = z.object({ action: z.literal('cancel') }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Unsupported reservation action.' })
  const row = sqlite.prepare('SELECT * FROM reservations WHERE id = ? AND user_id = ?')
    .get(Number(req.params.id), req.user.id)
  if (!row) return res.status(404).json({ error: 'Reservation request not found.' })
  sqlite.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(row.id)
  return res.json({ reservation: view(sqlite.prepare('SELECT * FROM reservations WHERE id = ?').get(row.id)) })
})

export default router

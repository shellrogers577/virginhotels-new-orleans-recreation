import mongoose from 'mongoose'

const reservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  roomId: { type: String, required: true, enum: ['chamber-king', 'chamber-double', 'grand-chamber-suite'] },
  checkIn: { type: String, required: true },
  checkOut: { type: String, required: true },
  adults: { type: Number, required: true, min: 1, max: 8 },
  children: { type: Number, required: true, min: 0, max: 8 },
  rooms: { type: Number, required: true, min: 1, max: 5 },
  nightlyRate: { type: Number, required: true },
  estimatedTotal: { type: Number, required: true },
  status: { type: String, enum: ['requested', 'cancelled'], default: 'requested', required: true },
  paymentStatus: { type: String, enum: ['awaiting_payment', 'paid'], default: 'awaiting_payment', required: true },
  paymentMethod: { type: String, enum: ['offline'] },
  paidAt: { type: Date },
  paidBy: { type: String },
}, { timestamps: true })

export default mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema)

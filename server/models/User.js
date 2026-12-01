import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true, maxlength: 80 },
  lastName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true, maxlength: 32 },
  passwordHash: { type: String, required: true, select: false },
  emailVerified: { type: Boolean, default: false, index: true },
  paymentAdminEmailVerifiedAt: { type: Date },
  paymentAdminVerificationTokenHash: { type: String, select: false },
  paymentAdminVerificationExpiresAt: { type: Date, select: false },
  verificationTokenHash: { type: String, select: false },
  verificationExpiresAt: { type: Date, select: false },
  verificationReturnTo: { type: String, select: false },
  resetTokenHash: { type: String, select: false },
  resetExpiresAt: { type: Date, select: false },
  resetReturnTo: { type: String, select: false },
  sessionVersion: { type: Number, default: 0 },
}, { timestamps: true })

export default mongoose.models.User || mongoose.model('User', userSchema)

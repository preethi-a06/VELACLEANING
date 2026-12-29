import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  bookingId: { type: String, required: true }, customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  razorpayOrderId: { type: String, required: true, unique: true }, razorpayPaymentId: { type: String, default: '' },
  paymentMethod: { type: String, required: true }, amount: { type: Number, required: true },
  status: { type: String, enum: ['Created', 'Paid', 'Failed'], default: 'Created' }, paymentDate: { type: Date },
}, { timestamps: true })

export default mongoose.model('Payment', paymentSchema)

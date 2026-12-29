import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, required: true, unique: true },
  quotationNumber: { type: String, required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerName: { type: String, required: true }, phone: { type: String, required: true },
  email: { type: String, required: true }, address: { type: String, required: true },
  service: { type: String, required: true }, category: { type: String, required: true },
  packageName: { type: String, required: true }, imageUrl: { type: String, default: '' },
  bookingDate: { type: Date, required: true }, bookingDay: { type: String, required: true },
  bookingTime: { type: String, required: true }, notes: { type: String, default: '', maxlength: 1500 },
  serviceAmount: { type: Number, required: true, min: 0 }, additionalCharges: { type: Number, default: 0, min: 0 },
  discount: { type: Number, default: 0, min: 0 }, totalAmount: { type: Number, required: true, min: 0 },
  bookingStatus: { type: String, enum: ['Pending Payment', 'Confirmed', 'Cancelled'], default: 'Pending Payment' },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid', 'Cash After Service'], default: 'Unpaid' },
  paymentId: { type: String, default: '' },
  quotationDate: { type: Date, default: Date.now },
}, { timestamps: true })

export default mongoose.model('Booking', bookingSchema)

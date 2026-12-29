import crypto from 'node:crypto'
import Razorpay from 'razorpay'
import Booking from '../models/Booking.js'
import Payment from '../models/Payment.js'

function gateway() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error('Add Razorpay test keys to backend/.env first.')
  if (!process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) throw new Error('Only Razorpay test-mode keys are accepted by this project.')
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
}

export async function createOrder(req, res) {
  const { bookingId, paymentMethod } = req.body
  const booking = await Booking.findOne({ bookingId, customer: req.user._id })
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  if (booking.paymentStatus === 'Paid') return res.status(409).json({ message: 'This booking is already paid.' })
  if (paymentMethod === 'Cash After Service') {
    booking.paymentStatus = 'Cash After Service'
    booking.bookingStatus = 'Confirmed'
    await booking.save()
    await Payment.create({ booking: booking._id, bookingId: booking.bookingId, customer: req.user._id, razorpayOrderId: `CASH-${booking.bookingId}`, paymentMethod, amount: booking.totalAmount, status: 'Created' })
    return res.status(201).json({ cashDue: true, booking })
  }
  const order = await gateway().orders.create({ amount: Math.round(booking.totalAmount * 100), currency: 'INR', receipt: booking.bookingId, notes: { bookingId: booking.bookingId, customerId: req.user._id.toString() } })
  const payment = await Payment.create({ booking: booking._id, bookingId: booking.bookingId, customer: req.user._id, razorpayOrderId: order.id, paymentMethod: String(paymentMethod || 'Razorpay'), amount: booking.totalAmount })
  res.status(201).json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID, paymentId: payment._id, customer: { name: booking.customerName, email: booking.email, phone: booking.phone } })
}

export async function verifyPayment(req, res) {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body
  if (![orderId, paymentId, signature].every(x => typeof x === 'string' && x)) return res.status(400).json({ message: 'Payment verification details are incomplete.' })
  const payment = await Payment.findOne({ razorpayOrderId: orderId, customer: req.user._id })
  if (!payment) return res.status(404).json({ message: 'Payment order not found.' })
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest()
  let received
  try { received = Buffer.from(signature, 'hex') } catch { received = Buffer.alloc(0) }
  if (received.length !== expected.length || !crypto.timingSafeEqual(expected, received)) return res.status(400).json({ message: 'Payment signature could not be verified.' })
  const remotePayment = await gateway().payments.fetch(paymentId)
  if (remotePayment.order_id !== orderId || remotePayment.status !== 'captured' || remotePayment.amount !== Math.round(payment.amount * 100)) return res.status(400).json({ message: 'Payment is not captured for the expected booking amount.' })
  payment.razorpayPaymentId = paymentId
  payment.status = 'Paid'
  payment.paymentDate = new Date()
  await payment.save()
  const booking = await Booking.findOneAndUpdate({ _id: payment.booking, customer: req.user._id }, { paymentStatus: 'Paid', bookingStatus: 'Confirmed' }, { new: true })
  booking.paymentId = paymentId
  await booking.save()
  res.json({ message: 'Payment verified.', payment, booking })
}

export async function paymentStatus(req, res) {
  const booking = await Booking.findOne({ bookingId: req.params.bookingId, customer: req.user._id })
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  const payment = await Payment.findOne({ booking: booking._id, customer: req.user._id }).sort({ createdAt: -1 })
  res.json({ paymentStatus: booking.paymentStatus, bookingStatus: booking.bookingStatus, payment })
}

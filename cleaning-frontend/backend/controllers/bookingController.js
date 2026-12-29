import crypto from 'node:crypto'
import PDFDocument from 'pdfkit'
import Booking from '../models/Booking.js'

const catalog = {
  'Kitchen Cleaning': { base: 1599, packages: ['Basic Kitchen Cleaning', 'Deep Kitchen Cleaning', 'Chimney Cleaning', 'Kitchen Cabinet Cleaning', 'Complete Kitchen Cleaning'] },
  'Bathroom Cleaning': { base: 1299, packages: ['Basic Bathroom Cleaning', 'Deep Bathroom Cleaning', 'Complete Bathroom Cleaning'] },
  'Painting Service': { base: 2999, packages: ['Single Room Refresh', 'Two Room Refresh', 'Whole Home Painting'] },
  'Homemaker Service': { base: 1999, packages: ['Half Day Help', 'Full Day Help', 'Weekly Care'] },
  'Appliances Cleaning': { base: 1799, packages: ['Single Appliance', 'Kitchen Appliance Set', 'Complete Appliance Care'] },
  'Upholstery Cleaning': { base: 1299, packages: ['Sofa Refresh', 'Mattress Cleaning', 'Complete Upholstery'] },
  'Office Cleaning': { base: 3499, packages: ['Small Office', 'Deep Office Clean', 'Large Office'] },
  'House Cleaning': { base: 1499, packages: ['Basic House Cleaning', 'Deep House Cleaning', 'Complete House Cleaning'] },
}
const money = n => `INR ${Number(n).toLocaleString('en-IN')}`
const ownBooking = (bookingId, userId) => Booking.findOne({ bookingId, customer: userId })

export async function createBooking(req, res) {
  const { service, packageName, package: pkg, address, bookingDate, bookingTime, notes, category } = req.body
  const chosenPackage = packageName || pkg
  const entry = catalog[service]
  if (!entry || !entry.packages.includes(chosenPackage)) return res.status(400).json({ message: 'Choose a valid service and package.' })
  if (!String(address || '').trim() || !bookingDate || !bookingTime) return res.status(400).json({ message: 'Address, date, and preferred time are required.' })
  const dateOnly = String(bookingDate).slice(0, 10)
  const today = new Date().toISOString().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly) || dateOnly < today) return res.status(400).json({ message: 'Choose a valid date from today onwards.' })
  const bookingDay = new Date(`${dateOnly}T00:00:00.000Z`).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })
  const serviceAmount = entry.base + entry.packages.indexOf(chosenPackage) * 500
  const additionalCharges = 0
  const discount = 0
  const totalAmount = serviceAmount + additionalCharges - discount
  const bookingId = `VEL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`
  const quotationNumber = `VQ-${crypto.randomBytes(5).toString('hex').toUpperCase()}`
  const booking = await Booking.create({
    bookingId, quotationNumber, customer: req.user._id, customerName: req.user.name,
    phone: req.user.phone, email: req.user.email, address: String(address).trim(),
    service, category: String(category || service).trim(), packageName: chosenPackage,
    imageUrl: req.file ? `/uploads/${req.file.filename}` : '',
    bookingDate: new Date(`${dateOnly}T00:00:00.000Z`), bookingDay, bookingTime,
    notes: String(notes || '').slice(0, 1500), serviceAmount, additionalCharges, discount, totalAmount,
  })
  res.status(201).json({ booking })
}

export async function myBookings(req, res) {
  const bookings = await Booking.find({ customer: req.user._id }).sort({ createdAt: -1 })
  res.json({ bookings })
}

export async function getBooking(req, res) {
  const booking = await ownBooking(req.params.bookingId, req.user._id)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  res.json({ booking })
}

export async function quotationPdf(req, res) {
  const booking = await ownBooking(req.params.bookingId, req.user._id)
  if (!booking) return res.status(404).json({ message: 'Booking not found.' })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${booking.quotationNumber}.pdf"`)
  const pdf = new PDFDocument({ size: 'A4', margin: 52 })
  pdf.pipe(res)
  pdf.fillColor('#456c50').fontSize(22).text('VELA  |  CLEANING SERVICE')
  pdf.moveDown().fillColor('#203b32').fontSize(24).text('Quotation')
  pdf.fontSize(10).fillColor('#68766c').text(`Quotation number: ${booking.quotationNumber}`)
  pdf.text(`Quotation date: ${booking.quotationDate.toLocaleDateString('en-IN')}`)
  pdf.moveDown().fillColor('#203b32').fontSize(12)
  for (const [label, value] of [['Customer', booking.customerName], ['Address', booking.address], ['Phone', booking.phone], ['Email', booking.email], ['Booking ID', booking.bookingId], ['Service', booking.service], ['Package', booking.packageName], ['Booking date', booking.bookingDate.toLocaleDateString('en-IN')], ['Booking time', booking.bookingTime]]) pdf.text(`${label}: ${value}`)
  pdf.moveDown().fontSize(11).text(`Service amount: ${money(booking.serviceAmount)}`)
  pdf.text(`Additional charges: ${money(booking.additionalCharges)}`).text(`Discount: ${money(booking.discount)}`)
  pdf.moveDown().fillColor('#456c50').fontSize(18).text(`Total amount: ${money(booking.totalAmount)}`)
  pdf.end()
}

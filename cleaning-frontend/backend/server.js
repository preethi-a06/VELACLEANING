import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDatabase } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import employeeRoutes from './routes/employeeRoutes.js'
import requireAuth from './middleware/authMiddleware.js'

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.env') })
const app = express()
const port = Number(process.env.PORT || 5000)
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
const uploadsPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'uploads')
app.use(cors({ origin: frontendUrl.split(',').map(x => x.trim()), credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/employee', employeeRoutes)
app.use('/uploads', requireAuth, express.static(uploadsPath))
app.use((err, _req, res, _next) => {
  console.error(err)
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Image must be 5 MB or smaller.' })
  if (err instanceof SyntaxError) return res.status(400).json({ message: 'Request body is not valid JSON.' })
  res.status(err.status || 500).json({ message: err.message || 'Something went wrong. Please try again.' })
})
try {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) throw new Error('Set JWT_SECRET to at least 32 characters in backend/.env')
  await connectDatabase()
  app.listen(port, () => console.log(`VELA API listening on http://localhost:${port}`))
} catch (error) {
  console.error(`Backend startup failed: ${error.message}`)
  process.exitCode = 1
}

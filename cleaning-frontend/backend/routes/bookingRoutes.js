import { Router } from 'express'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import requireAuth from '../middleware/authMiddleware.js'
import { createBooking, getBooking, myBookings, quotationPdf } from '../controllers/bookingController.js'

const router = Router()
const here = path.dirname(fileURLToPath(import.meta.url))
const uploads = path.resolve(here, '../uploads')
fs.mkdirSync(uploads, { recursive: true })
const storage = multer.diskStorage({ destination: uploads, filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`) })
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) { const error = new Error('Upload a JPG, PNG, or WebP image.'); error.status = 400; return cb(error) }
  cb(null, true)
} })

router.use(requireAuth)
router.post('/', upload.single('image'), createBooking)
router.get('/my-bookings', myBookings)
router.get('/:bookingId/quotation', quotationPdf)
router.get('/:bookingId', getBooking)
export default router

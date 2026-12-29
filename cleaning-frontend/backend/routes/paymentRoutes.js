import { Router } from 'express'
import requireAuth from '../middleware/authMiddleware.js'
import { createOrder, paymentStatus, verifyPayment } from '../controllers/paymentController.js'

const router = Router()
router.use(requireAuth)
router.post('/create-order', createOrder)
router.post('/verify', verifyPayment)
router.get('/status/:bookingId', paymentStatus)
export default router

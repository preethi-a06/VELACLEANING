import { Router } from 'express'
import { login, logout, profile, signup, updateProfile } from '../controllers/authController.js'
import requireAuth from '../middleware/authMiddleware.js'

const router = Router()
router.post('/signup', signup)
router.post('/login', login)
router.post('/logout', logout)
router.get('/profile', requireAuth, profile)
router.put('/profile', requireAuth, updateProfile)
export default router

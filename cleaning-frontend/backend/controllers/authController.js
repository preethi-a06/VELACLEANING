import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const publicUser = user => ({ id: user._id, name: user.name, mobile: user.phone, phone: user.phone, email: user.email, address: user.address, role: user.role || 'customer', registrationDate: user.registrationDate })
function setSession(res, user) {
  const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie('vela_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' })
}

export async function signup(req, res) {
  const { name, phone, mobile, email, address, password } = req.body
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const phoneValue = String(phone || mobile || '').trim()
  if (![name, phoneValue, normalizedEmail, address, password].every(x => typeof x === 'string' && x.trim())) return res.status(400).json({ message: 'Complete all required fields.' })
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return res.status(400).json({ message: 'Enter a valid email address.' })
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' })
  if (Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ message: 'Password must be 72 bytes or fewer.' })
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' })
  const hash = await bcrypt.hash(password, 12)
  const user = await User.create({ name: name.trim(), phone: phoneValue, email: normalizedEmail, address: address.trim(), password: hash })
  res.status(201).json({ message: 'Account created. Please log in.', user: publicUser(user) })
}

export async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = req.body.password
  if (!email || typeof password !== 'string') return res.status(400).json({ message: 'Enter your email and password.' })
  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Email or password is incorrect.' })
  setSession(res, user)
  res.json({ message: 'Logged in successfully.', user: publicUser(user) })
}

export function logout(req, res) {
  res.clearCookie('vela_token', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' })
  res.json({ message: 'Logged out.' })
}

export function profile(req, res) { res.json({ user: publicUser(req.user) }) }

export async function updateProfile(req, res) {
  const { address, phone, mobile } = req.body
  if (!String(address || '').trim() || !String(phone || mobile || '').trim()) return res.status(400).json({ message: 'Address and phone number are required.' })
  if (String(phone || mobile).trim().length < 7 || String(phone || mobile).trim().length > 24) return res.status(400).json({ message: 'Enter a valid phone number.' })
  req.user.address = String(address).trim()
  req.user.phone = String(phone || mobile).trim()
  await req.user.save()
  res.json({ message: 'Profile updated.', user: publicUser(req.user) })
}

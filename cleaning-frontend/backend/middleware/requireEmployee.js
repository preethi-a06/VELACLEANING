export default function requireEmployee(req, res, next) {
  if (req.user?.role !== 'employee') return res.status(403).json({ message: 'Employee access is required.' })
  next()
}

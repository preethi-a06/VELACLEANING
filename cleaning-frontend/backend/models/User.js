import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 24 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  role: { type: String, enum: ['customer', 'employee', 'admin'], default: 'customer', index: true },
  password: { type: String, required: true, select: false },
  registrationDate: { type: Date, default: Date.now },
}, { timestamps: true })

export default mongoose.model('User', userSchema)

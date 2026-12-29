import mongoose from 'mongoose'

const employeeRecordSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, required: true, index: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, strict: true })

employeeRecordSchema.index({ employee: 1, kind: 1, createdAt: -1 })
export default mongoose.model('EmployeeRecord', employeeRecordSchema)

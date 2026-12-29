import { Router } from 'express'
import bcrypt from 'bcryptjs'
import EmployeeRecord from '../models/EmployeeRecord.js'
import requireAuth from '../middleware/authMiddleware.js'
import requireEmployee from '../middleware/requireEmployee.js'

const router = Router()
router.use(requireAuth, requireEmployee)
const kinds = new Set(['tasks','attendance','schedule','leave','performance','feedback','notifications','history','complaints','salary','holidays'])
const clean = value => String(value ?? '').trim()
const validId = id => /^[a-f\d]{24}$/i.test(id)

router.get('/profile', (req,res) => res.json({ user: { id:req.user._id, name:req.user.name, email:req.user.email, phone:req.user.phone, address:req.user.address } }))
router.put('/profile', async (req,res) => {
  const {name,email,phone,address}=req.body
  if (![name,email,phone,address].every(x=>typeof x==='string'&&x.trim())) return res.status(400).json({message:'Complete all profile fields.'})
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return res.status(400).json({message:'Enter a valid email address.'})
  if (phone.trim().length<7||phone.trim().length>24) return res.status(400).json({message:'Enter a valid phone number.'})
  req.user.name=name.trim().slice(0,100);req.user.email=email.trim().toLowerCase();req.user.phone=phone.trim();req.user.address=address.trim().slice(0,500)
  try{await req.user.save()}catch(e){if(e.code===11000)return res.status(409).json({message:'That email address is already in use.'});throw e}
  res.json({message:'Profile updated.'})
})
router.put('/password', async (req,res) => {
  const {currentPassword,newPassword}=req.body
  if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8||Buffer.byteLength(newPassword,'utf8')>72)return res.status(400).json({message:'Enter your current password and a new password of 8–72 bytes.'})
  const user=await req.user.constructor.findById(req.user._id).select('+password')
  if(!user||!await bcrypt.compare(currentPassword,user.password))return res.status(401).json({message:'Current password is incorrect.'})
  user.password=await bcrypt.hash(newPassword,12);await user.save();res.json({message:'Password updated.'})
})
router.get('/:kind', async (req,res) => {
  if(!kinds.has(req.params.kind))return res.status(404).json({message:'Employee module not found.'})
  const rows=await EmployeeRecord.find({employee:req.user._id,kind:req.params.kind}).sort({createdAt:-1}).limit(200).lean()
  res.json({items:rows.map(x=>({_id:x._id,...x.data,createdAt:x.createdAt,updatedAt:x.updatedAt}))})
})
router.post('/attendance', async (req,res) => {
  const {action}=req.body
  if(!['check-in','check-out'].includes(action))return res.status(400).json({message:'Choose check-in or check-out.'})
  const start=new Date();start.setHours(0,0,0,0)
  let record=await EmployeeRecord.findOne({employee:req.user._id,kind:'attendance',createdAt:{$gte:start}}).sort({createdAt:-1})
  if(action==='check-in'){
    if(record?.data?.checkIn)return res.status(409).json({message:'You have already checked in today.'})
    if(!record)record=new EmployeeRecord({employee:req.user._id,kind:'attendance',data:{date:new Date()}})
    record.data={...record.data,checkIn:new Date()}
  }else{
    if(!record?.data?.checkIn)return res.status(409).json({message:'Check in before checking out.'})
    if(record.data.checkOut)return res.status(409).json({message:'You have already checked out today.'})
    const checkOut=new Date(),hours=Math.max(0,Math.round((checkOut-new Date(record.data.checkIn))/360000)/10)
    record.data={...record.data,checkOut,hours}
  }
  await record.save();res.json({message:'Attendance recorded.',item:{_id:record._id,...record.data}})
})
router.post('/leave', async(req,res)=>{
  const {category,start,end,reason}=req.body
  const from=new Date(start),to=new Date(end)
  if(!category||!reason||!start||!end||Number.isNaN(+from)||Number.isNaN(+to)||from>to||reason.trim().length<8)return res.status(400).json({message:'Choose a valid date range and provide a reason of at least 8 characters.'})
  const item=await EmployeeRecord.create({employee:req.user._id,kind:'leave',data:{category:clean(category).slice(0,50),start:from.toISOString().slice(0,10),end:to.toISOString().slice(0,10),reason:clean(reason).slice(0,1000),status:'Pending'}})
  res.status(201).json({message:'Leave request submitted.',item:{_id:item._id,...item.data}})
})
router.post('/complaints', async(req,res)=>{
  const {category,subject,message}=req.body
  if(!clean(message)||clean(message).length<10)return res.status(400).json({message:'Describe the concern in at least 10 characters.'})
  const item=await EmployeeRecord.create({employee:req.user._id,kind:'complaints',data:{category:clean(category).slice(0,60),subject:clean(subject).slice(0,120),message:clean(message).slice(0,2000),status:'Received'}})
  res.status(201).json({message:'Complaint submitted.',item:{_id:item._id,...item.data}})
})
router.patch('/tasks/:id', async(req,res)=>{
  if(!validId(req.params.id))return res.status(400).json({message:'Invalid task ID.'})
  const {status}=req.body
  if(!['Pending','In Progress','Completed'].includes(status))return res.status(400).json({message:'Choose Pending, In Progress, or Completed.'})
  const item=await EmployeeRecord.findOneAndUpdate({_id:req.params.id,employee:req.user._id,kind:'tasks'},{$set:{'data.status':status}},{new:true})
  if(!item)return res.status(404).json({message:'Task not found.'})
  res.json({message:'Task status updated.',item:{_id:item._id,...item.data}})
})
router.get('/tasks/:id',async(req,res)=>{
  if(!validId(req.params.id))return res.status(400).json({message:'Invalid task ID.'})
  const item=await EmployeeRecord.findOne({_id:req.params.id,employee:req.user._id,kind:'tasks'}).lean()
  if(!item)return res.status(404).json({message:'Task not found.'})
  res.json({item:{_id:item._id,...item.data}})
})
export default router

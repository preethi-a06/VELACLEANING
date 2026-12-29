import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import { connectDatabase } from '../config/db.js'
import User from '../models/User.js'

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') })
const rl=readline.createInterface({input:stdin,output:stdout})
const ask=label=>rl.question(label)
async function secret(label){
  if(!stdin.isTTY||typeof stdin.setRawMode!=='function')return ask(label)
  stdout.write(label);stdin.setRawMode(true);stdin.resume();let value=''
  return new Promise((resolve,reject)=>{const onData=key=>{const s=key.toString();if(s==='\u0003'){stdin.setRawMode(false);stdin.off('data',onData);reject(new Error('Cancelled.'));return}if(s==='\r'||s==='\n'){stdout.write('\n');stdin.setRawMode(false);stdin.off('data',onData);resolve(value);return}if(s==='\u007f'){value=value.slice(0,-1);return}value+=s};stdin.on('data',onData)})
}
try{
  await connectDatabase()
  const name=(await ask('Employee name: ')).trim(),phone=(await ask('Phone number: ')).trim(),email=(await ask('Work email: ')).trim().toLowerCase(),address=(await ask('Home address: ')).trim(),password=await secret('Temporary password (8+ characters): ')
  if(!name||!phone||!address||!/^\S+@\S+\.\S+$/.test(email)||password.length<8||Buffer.byteLength(password,'utf8')>72)throw new Error('Enter valid details and a password of 8–72 bytes.')
  if(await User.exists({email}))throw new Error('An account with this email already exists.')
  await User.create({name,phone,email,address,password:await bcrypt.hash(password,12),role:'employee'})
  console.log(`Employee account created for ${email}. The employee can sign in at the VELA login page.`)
}catch(error){console.error(`Employee setup failed: ${error.message}`);process.exitCode=1}
finally{rl.close();process.exit()}

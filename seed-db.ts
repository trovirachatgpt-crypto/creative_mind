import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

async function seed() {
  const branch1 = await db.branch.upsert({
    where: { code: 'BR1' },
    update: {},
    create: { name: 'Creative Mind - Main Center', code: 'BR1', address: '123 Health Avenue, Koramangala', phone: '+91 80 1234 5678', email: 'main@creativemind.com', city: 'Bangalore', state: 'Karnataka', pincode: '560034' },
  })
  const branch2 = await db.branch.upsert({
    where: { code: 'BR2' },
    update: {},
    create: { name: 'Creative Mind - East Branch', code: 'BR2', address: '456 Wellness Road, Indiranagar', phone: '+91 80 8765 4321', email: 'east@creativemind.com', city: 'Bangalore', state: 'Karnataka', pincode: '560038' },
  })

  await db.user.upsert({ where: { email: 'admin@creativemind.com' }, update: { name: 'Dr. Anita Sharma', role: 'super_admin', password: 'admin123', branchId: null }, create: { email: 'admin@creativemind.com', password: 'admin123', name: 'Dr. Anita Sharma', phone: '+91 98765 43210', role: 'super_admin' } })
  await db.user.upsert({ where: { email: 'admin1@creativemind.com' }, update: { name: 'Sanjay Verma', role: 'admin', password: 'admin123', branchId: branch1.id }, create: { email: 'admin1@creativemind.com', password: 'admin123', name: 'Sanjay Verma', phone: '+91 98765 43211', role: 'admin', branchId: branch1.id } })
  await db.user.upsert({ where: { email: 'admin2@creativemind.com' }, update: { name: 'Priya Desai', role: 'admin', password: 'admin123', branchId: branch2.id }, create: { email: 'admin2@creativemind.com', password: 'admin123', name: 'Priya Desai', phone: '+91 98765 43212', role: 'admin', branchId: branch2.id } })

  const br1 = [
    { email: 'reception1@creativemind.com', name: 'Meera Krishnan', role: 'receptionist', phone: '+91 98765 43213' },
    { email: 'speech1@creativemind.com', name: 'Dr. Ravi Menon', role: 'therapist_speech', phone: '+91 98765 43214', therapyType: 'Speech Therapy' },
    { email: 'ot1@creativemind.com', name: 'Anjali Nair', role: 'therapist_ot', phone: '+91 98765 43215', therapyType: 'Occupational Therapy' },
    { email: 'behavioral1@creativemind.com', name: 'Rahul Sharma', role: 'therapist_behavioral', phone: '+91 98765 43216', therapyType: 'Behavioral Therapy' },
    { email: 'remedial1@creativemind.com', name: 'Anjali Deshmukh', role: 'therapist_remedial', phone: '+91 98765 43217', therapyType: 'Remedial Therapy' },
    { email: 'psych1@creativemind.com', name: 'Dr. Neha Gupta', role: 'psychologist', phone: '+91 98765 43218' },
    { email: 'parent1@creativemind.com', name: 'Rajesh Sharma', role: 'parent', phone: '+91 98765 43219' },
  ]
  const br2 = [
    { email: 'reception2@creativemind.com', name: 'Kavitha Reddy', role: 'receptionist', phone: '+91 98765 43220' },
    { email: 'speech2@creativemind.com', name: 'Dr. Suresh Iyer', role: 'therapist_speech', phone: '+91 98765 43221', therapyType: 'Speech Therapy' },
    { email: 'ot2@creativemind.com', name: 'Divya Menon', role: 'therapist_ot', phone: '+91 98765 43222', therapyType: 'Occupational Therapy' },
    { email: 'behavioral2@creativemind.com', name: 'Vikram Patel', role: 'therapist_behavioral', phone: '+91 98765 43223', therapyType: 'Behavioral Therapy' },
    { email: 'remedial2@creativemind.com', name: 'Swati Kulkarni', role: 'therapist_remedial', phone: '+91 98765 43224', therapyType: 'Remedial Therapy' },
    { email: 'psych2@creativemind.com', name: 'Dr. Amit Joshi', role: 'psychologist', phone: '+91 98765 43225' },
    { email: 'parent2@creativemind.com', name: 'Sunil Kumar', role: 'parent', phone: '+91 98765 43226' },
  ]

  for (const s of br1) {
    await db.user.upsert({ where: { email: s.email }, update: { name: s.name, role: s.role, branchId: branch1.id }, create: { ...s, password: 'admin123', branchId: branch1.id } })
  }
  for (const s of br2) {
    await db.user.upsert({ where: { email: s.email }, update: { name: s.name, role: s.role, branchId: branch2.id }, create: { ...s, password: 'admin123', branchId: branch2.id } })
  }

  console.log('Seed completed!')
  console.log('Branches:', branch1.name, branch2.name)
  console.log('Users: Super Admin + 2 Branch Admins + 14 staff = 17 total')
  await db.$disconnect()
}

seed().catch(e => { console.error(e); process.exit(1) })

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.SUPERADMIN_EMAIL || 'admin@tillmate.com'
  const password = process.env.SUPERADMIN_PASSWORD || 'admin123'
  const name = process.env.SUPERADMIN_NAME || 'Super Admin'

  // Check if super admin already exists
  const existing = await prisma.superAdmin.findUnique({
    where: { email },
  })

  if (existing) {
    console.log(`Super admin with email ${email} already exists`)
    return
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10)

  // Create super admin
  const superAdmin = await prisma.superAdmin.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  })

  console.log(`✅ Super admin created successfully!`)
  console.log(`Email: ${email}`)
  console.log(`Password: ${password}`)
  console.log(`ID: ${superAdmin.id}`)
}

main()
  .catch((e) => {
    console.error('Error creating super admin:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


#!/usr/bin/env tsx

/**
 * Create Super Admin Script
 * 
 * Usage:
 *   npm run create-superadmin -- --email admin@example.com --password securepassword --name "Admin Name"
 *   or
 *   tsx scripts/create-superadmin.ts --email admin@example.com --password securepassword --name "Admin Name"
 */

import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/auth'

const prisma = new PrismaClient()

interface Args {
  email?: string
  password?: string
  name?: string
}

function parseArgs(): Args {
  const args: Args = {}
  const argv = process.argv.slice(2)

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const nextArg = argv[i + 1]

    if (arg === '--email' && nextArg) {
      args.email = nextArg
      i++
    } else if (arg === '--password' && nextArg) {
      args.password = nextArg
      i++
    } else if (arg === '--name' && nextArg) {
      args.name = nextArg
      i++
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Create Super Admin Script

Usage:
  npm run create-superadmin -- --email <email> --password <password> [--name <name>]
  tsx scripts/create-superadmin.ts --email <email> --password <password> [--name <name>]

Arguments:
  --email <email>      Super admin email (required)
  --password <password> Super admin password (required)
  --name <name>        Super admin name (optional, defaults to "Super Admin")
  --help, -h           Show this help message

Examples:
  npm run create-superadmin -- --email admin@example.com --password SecurePass123
  npm run create-superadmin -- --email admin@example.com --password SecurePass123 --name "John Doe"
      `)
      process.exit(0)
    }
  }

  return args
}

async function main() {
  const args = parseArgs()

  // Validate required arguments
  if (!args.email) {
    console.error('❌ Error: --email is required')
    console.error('Run with --help to see usage instructions')
    process.exit(1)
  }

  if (!args.password) {
    console.error('❌ Error: --password is required')
    console.error('Run with --help to see usage instructions')
    process.exit(1)
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(args.email)) {
    console.error('❌ Error: Invalid email format')
    process.exit(1)
  }

  // Validate password length
  if (args.password.length < 6) {
    console.error('❌ Error: Password must be at least 6 characters long')
    process.exit(1)
  }

  const email = args.email
  const password = args.password
  const name = args.name || 'Super Admin'

  try {
    // Check if super admin already exists
    const existing = await prisma.superAdmin.findUnique({
      where: { email },
    })

    if (existing) {
      console.log(`⚠️  Super admin with email "${email}" already exists`)
      console.log(`   ID: ${existing.id}`)
      console.log(`   Name: ${existing.name}`)
      console.log(`   Created: ${existing.createdAt.toLocaleString()}`)
      console.log('\n   If you want to update the password, please use a different script or update manually.')
      process.exit(1)
    }

    // Hash password
    console.log('🔐 Hashing password...')
    const hashedPassword = await hashPassword(password)

    // Create super admin
    console.log('👤 Creating super admin...')
    const superAdmin = await prisma.superAdmin.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    })

    console.log('\n✅ Super admin created successfully!')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log(`   ID:       ${superAdmin.id}`)
    console.log(`   Name:     ${superAdmin.name}`)
    console.log(`   Email:    ${superAdmin.email}`)
    console.log(`   Created:  ${superAdmin.createdAt.toLocaleString()}`)
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('\n⚠️  Please save these credentials securely!')
    console.log(`   Email:    ${email}`)
    console.log(`   Password: ${password}`)
    console.log('\n')
  } catch (error: any) {
    console.error('❌ Error creating super admin:', error.message)
    if (error.code === 'P2002') {
      console.error('   A super admin with this email already exists')
    }
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()


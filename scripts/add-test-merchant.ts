import { prisma } from '../lib/prisma'
import { hashPassword } from '../lib/auth'

async function addTestMerchant() {
  try {
    // Default test merchant credentials
    const testMerchant = {
      name: 'Test Merchant',
      email: 'test@merchant.com',
      password: 'testpassword123',
      wallet: 1000.0, // Starting wallet balance
    }

    console.log('Creating test merchant...')
    console.log(`Name: ${testMerchant.name}`)
    console.log(`Email: ${testMerchant.email}`)
    console.log(`Password: ${testMerchant.password}`)
    console.log(`Initial Wallet: $${testMerchant.wallet}`)

    // Check if merchant already exists
    const existing = await prisma.merchant.findUnique({
      where: { email: testMerchant.email },
    })

    if (existing) {
      console.log('\n⚠️  Merchant with this email already exists!')
      console.log(`Merchant ID: ${existing.id}`)
      console.log(`Name: ${existing.name}`)
      console.log(`Email: ${existing.email}`)
      console.log(`Wallet Balance: $${existing.wallet}`)
      return
    }

    // Hash password
    const hashedPassword = await hashPassword(testMerchant.password)

    // Create merchant
    const merchant = await prisma.merchant.create({
      data: {
        name: testMerchant.name,
        email: testMerchant.email,
        password: hashedPassword,
        wallet: testMerchant.wallet,
      },
    })

    console.log('\n✅ Test merchant created successfully!')
    console.log(`Merchant ID: ${merchant.id}`)
    console.log(`Name: ${merchant.name}`)
    console.log(`Email: ${merchant.email}`)
    console.log(`Wallet Balance: $${merchant.wallet}`)
    console.log(`Created At: ${merchant.createdAt}`)
  } catch (error: any) {
    console.error('\n❌ Error creating test merchant:', error.message)
    if (error.code === 'P2002') {
      console.error('A merchant with this email already exists.')
    }
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
addTestMerchant()


import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const merchantData = await (prisma as any).merchant.findUnique({
      where: { id: merchant.merchantId },
      select: {
        id: true,
        name: true,
        email: true,
        wallet: true,
      },
    })

    if (!merchantData) {
      return NextResponse.json(
        { error: 'Merchant not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ merchant: merchantData })
  } catch (error) {
    console.error('Get merchant error:', error)
    return NextResponse.json(
      { error: 'Failed to get merchant' },
      { status: 500 }
    )
  }
}

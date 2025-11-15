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

    const transactions = await (prisma as any).transaction.findMany({
      where: { merchantId: merchant.merchantId },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit to last 50 transactions
    })

    return NextResponse.json({ transactions })
  } catch (error) {
    console.error('Get transactions error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}

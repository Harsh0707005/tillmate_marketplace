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
      take: 100, // Limit to last 100 transactions
    })

    // Format transactions for frontend
    const formattedTransactions = transactions.map((tx: any) => ({
      id: tx.id,
      type: tx.type,
      direction: tx.direction,
      status: tx.status,
      amount: tx.amount,
      productName: tx.productName,
      productCategory: tx.productCategory,
      recipientEmail: tx.recipientEmail,
      recipientPhone: tx.recipientPhone,
      recipientName: tx.recipientName,
      countryCode: tx.countryCode,
      externalTransactionId: tx.externalTransactionId,
      correlationId: tx.correlationId,
      notes: tx.notes,
      metadata: tx.metadata,
      createdAt: tx.createdAt,
      updatedAt: tx.updatedAt,
    }))

    return NextResponse.json({ transactions: formattedTransactions })
  } catch (error) {
    console.error('Get transactions error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}

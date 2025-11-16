import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const timeframe = searchParams.get('timeframe') || '7d' // 7d, 30d, 90d, all

    // Calculate date range
    let startDate: Date | null = null
    const now = new Date()
    
    switch (timeframe) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        break
      case 'all':
      default:
        startDate = null
    }

    const dateFilter = startDate ? { createdAt: { gte: startDate } } : {}

    // Get total merchants count
    const totalMerchants = await prisma.merchant.count()

    // Get gift card stats
    const giftCardTransactions = await prisma.transaction.findMany({
      where: {
        type: 'GIFT_CARD',
        status: 'SUCCESS',
        ...dateFilter,
      },
      select: {
        amount: true,
        merchantId: true,
        merchant: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    const giftCardAmount = giftCardTransactions.reduce((sum, t) => sum + t.amount, 0)
    const giftCardCount = giftCardTransactions.length

    // Get topup stats
    const topupTransactions = await prisma.transaction.findMany({
      where: {
        type: 'MOBILE_TOPUP',
        status: 'SUCCESS',
        ...dateFilter,
      },
      select: {
        amount: true,
        merchantId: true,
        merchant: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    const topupAmount = topupTransactions.reduce((sum, t) => sum + t.amount, 0)
    const topupCount = topupTransactions.length

    // Get physical items stats
    const physicalOrders = await prisma.order.findMany({
      where: dateFilter,
      select: {
        totalPrice: true,
        quantity: true,
        merchantId: true,
        merchant: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    const physicalItemsAmount = physicalOrders.reduce((sum, o) => sum + o.totalPrice, 0)
    const physicalItemsCount = physicalOrders.reduce((sum, o) => sum + o.quantity, 0)

    // Get top merchants by transaction volume
    const merchantStats = new Map<number, { name: string; email: string; totalAmount: number; transactionCount: number; orderCount: number }>()
    
    // Add gift card transactions
    giftCardTransactions.forEach(t => {
      const existing = merchantStats.get(t.merchantId) || {
        name: t.merchant.name,
        email: t.merchant.email,
        totalAmount: 0,
        transactionCount: 0,
        orderCount: 0,
      }
      existing.totalAmount += t.amount
      existing.transactionCount += 1
      merchantStats.set(t.merchantId, existing)
    })

    // Add topup transactions
    topupTransactions.forEach(t => {
      const existing = merchantStats.get(t.merchantId) || {
        name: t.merchant.name,
        email: t.merchant.email,
        totalAmount: 0,
        transactionCount: 0,
        orderCount: 0,
      }
      existing.totalAmount += t.amount
      existing.transactionCount += 1
      merchantStats.set(t.merchantId, existing)
    })

    // Add physical orders
    physicalOrders.forEach(o => {
      const existing = merchantStats.get(o.merchantId) || {
        name: o.merchant.name,
        email: o.merchant.email,
        totalAmount: 0,
        transactionCount: 0,
        orderCount: 0,
      }
      existing.totalAmount += o.totalPrice
      existing.orderCount += o.quantity
      merchantStats.set(o.merchantId, existing)
    })

    const topMerchants = Array.from(merchantStats.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 5)

    // Get recent orders (last 10)
    const recentOrders = await prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        merchant: {
          select: {
            name: true,
            email: true,
          },
        },
        product: {
          select: {
            name: true,
            image: true,
          },
        },
      },
    })

    // Get recent transactions (last 10)
    const recentTransactions = await prisma.transaction.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      where: {
        type: { in: ['GIFT_CARD', 'MOBILE_TOPUP'] },
      },
      include: {
        merchant: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json({
      timeframe,
      stats: {
        totalMerchants,
        giftCardAmount,
        giftCardCount,
        topupAmount,
        topupCount,
        physicalItemsAmount,
        physicalItemsCount,
        totalRevenue: giftCardAmount + topupAmount + physicalItemsAmount,
      },
      topMerchants,
      recentOrders,
      recentTransactions,
    })
  } catch (error: any) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    )
  }
}


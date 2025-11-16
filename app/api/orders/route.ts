import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET all orders for the merchant
export async function GET() {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const orders = await prisma.order.findMany({
      where: { merchantId: merchant.merchantId },
      include: {
        product: {
          include: {
            category: true,
            subcategory: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ orders })
  } catch (error) {
    console.error('Get orders error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}

// POST create new order
export async function POST(request: Request) {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { productId, quantity } = await request.json()

    if (!productId || !quantity || quantity < 1) {
      return NextResponse.json(
        { error: 'Product ID and valid quantity are required' },
        { status: 400 }
      )
    }

    // Get product to calculate total price
    const product = await prisma.product.findUnique({
      where: { id: parseInt(productId) },
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const productPrice = product.price || 0
    if (productPrice === 0) {
      return NextResponse.json(
        { error: 'Product price is not set. Please contact support.' },
        { status: 400 }
      )
    }

    const totalPrice = productPrice * parseInt(quantity)

    // Check if merchant has enough balance
    const merchantData = await prisma.merchant.findUnique({
      where: { id: merchant.merchantId },
      select: { wallet: true },
    })

    if (!merchantData) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    if (merchantData.wallet < totalPrice) {
      return NextResponse.json(
        { 
          error: 'Insufficient wallet balance',
          required: totalPrice,
          current: merchantData.wallet,
          outstanding: totalPrice - merchantData.wallet,
        },
        { status: 400 }
      )
    }

    // Deduct from wallet and create order in a transaction
    const order = await prisma.$transaction(async (tx) => {
      // Deduct from wallet
      await tx.merchant.update({
        where: { id: merchant.merchantId },
        data: {
          wallet: {
            decrement: totalPrice,
          },
        },
      })

      // Create order
      const newOrder = await tx.order.create({
        data: {
          productId: parseInt(productId),
          merchantId: merchant.merchantId,
          quantity: parseInt(quantity),
          totalPrice,
          status: 'PENDING',
        },
        include: {
          product: {
            include: {
              category: true,
              subcategory: true,
            },
          },
        },
      })

      // Create transaction record for the order
      await (tx as any).transaction.create({
        data: {
          merchantId: merchant.merchantId,
          amount: totalPrice,
          type: 'ORDER',
          direction: 'DEBIT',
          status: 'SUCCESS',
          productId: parseInt(productId),
          productName: product.name,
          productCategory: 'Physical Item',
          correlationId: `order-${newOrder.id}`,
          metadata: {
            orderId: newOrder.id,
            quantity: parseInt(quantity),
          },
        },
      })

      return newOrder
    })

    return NextResponse.json({ order }, { status: 201 })
  } catch (error: any) {
    console.error('Create order error:', error)
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}

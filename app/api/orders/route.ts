import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sendOrderNotificationEmail } from '@/lib/email'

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
          merchant: {
            select: {
              name: true,
              email: true,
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

    // Send email notification to all super admins (non-blocking)
    // Don't await - let it run in background so order creation isn't delayed
    sendOrderNotificationToAdmins(order).catch((err) => {
      console.error('Failed to send order notification email:', err)
      // Don't fail the order creation if email fails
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

// Helper function to send order notification to all super admins
async function sendOrderNotificationToAdmins(order: any) {
  try {
    // Get all super admin emails
    const superAdmins = await prisma.superAdmin.findMany({
      select: { email: true },
    })

    if (superAdmins.length === 0) {
      console.log('No super admins found to send notification')
      return
    }

    // Check if merchant data is included in order
    if (!order.merchant) {
      console.error('Merchant data not found in order object')
      return
    }

    const superAdminEmails = superAdmins.map((admin) => admin.email)
    const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    // Send email to all super admins
    await sendOrderNotificationEmail(
      {
        orderId: order.id,
        merchantName: order.merchant.name,
        merchantEmail: order.merchant.email,
        productName: order.product.name,
        quantity: order.quantity,
        totalPrice: order.totalPrice,
        orderDate,
      },
      superAdminEmails
    )
      .then(() => {
        console.log(`Order notification sent to ${superAdminEmails.length} super admin(s)`)
      })
      .catch((error) => {
        console.error('Error sending order notification email:', error)
        throw error
      })
  } catch (error) {
    console.error('Failed to send order notification:', error)
    // Don't throw - we don't want email failures to affect order creation
  }
}

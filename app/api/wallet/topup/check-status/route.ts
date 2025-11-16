import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getStripeServer } from '@/lib/stripe'

export async function POST(request: Request) {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { paymentIntentId } = await request.json()

    if (!paymentIntentId) {
      return NextResponse.json(
        { error: 'Payment Intent ID is required' },
        { status: 400 }
      )
    }

    // Check transaction in database
    const transaction = await (prisma as any).transaction.findFirst({
      where: {
        merchantId: merchant.merchantId,
        externalTransactionId: paymentIntentId,
        type: 'WALLET_TOPUP',
      },
      orderBy: { createdAt: 'desc' },
    })

    if (!transaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    // If already succeeded, verify wallet balance and return success
    if (transaction.status === 'SUCCESS') {
      const merchantData = await (prisma as any).merchant.findUnique({
        where: { id: merchant.merchantId },
        select: { wallet: true },
      })

      return NextResponse.json({
        status: 'SUCCESS',
        transaction,
        walletBalance: merchantData?.wallet || 0,
      })
    }

    // Check with Stripe to verify payment status
    const stripe = await getStripeServer()
    let paymentIntent
    try {
      paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    } catch (error: any) {
      return NextResponse.json(
        { error: 'Failed to verify payment with Stripe', details: error.message },
        { status: 500 }
      )
    }

    // If payment succeeded but webhook hasn't processed it yet
    if (paymentIntent.status === 'succeeded' && transaction.status === 'PENDING') {
      // Don't update wallet here - only webhook should do that
      // Just report that payment succeeded but webhook hasn't been received
      const merchantData = await (prisma as any).merchant.findUnique({
        where: { id: merchant.merchantId },
        select: { wallet: true },
      })

      return NextResponse.json({
        status: 'PENDING_WEBHOOK',
        transaction,
        stripeStatus: paymentIntent.status,
        walletBalance: merchantData?.wallet || 0,
        message: 'Payment succeeded but webhook not received yet',
      })
    }

    // If payment failed
    if (paymentIntent.status === 'canceled' || paymentIntent.status === 'payment_failed') {
      await (prisma as any).transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'FAILED',
          notes: `Payment ${paymentIntent.status}`,
          metadata: {
            ...(transaction.metadata as any || {}),
            stripeStatus: paymentIntent.status,
            lastChecked: new Date().toISOString(),
          },
        },
      })

      return NextResponse.json({
        status: 'FAILED',
        transaction: {
          ...transaction,
          status: 'FAILED',
        },
      })
    }

    // Still processing
    return NextResponse.json({
      status: 'PENDING',
      transaction,
      stripeStatus: paymentIntent.status,
    })
  } catch (error: any) {
    console.error('Check payment status error:', error)
    return NextResponse.json(
      { error: 'Failed to check payment status' },
      { status: 500 }
    )
  }
}


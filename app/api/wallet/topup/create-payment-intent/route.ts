import { NextResponse } from 'next/server'
import { getMerchantFromRequest } from '@/lib/auth'
import { getStripeServer } from '@/lib/stripe'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const merchant = await getMerchantFromRequest()
    
    if (!merchant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { amount } = await request.json()

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    const stripe = await getStripeServer()

    // Create a PaymentIntent with the wallet topup amount
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        merchantId: merchant.merchantId.toString(),
        type: 'wallet_topup',
        amount: amount.toString(),
      },
    })

    if (!paymentIntent.client_secret) {
      throw new Error('Failed to create payment intent: No client secret')
    }

    // Create a pending transaction record to track this payment
    await (prisma as any).transaction.create({
      data: {
        merchantId: merchant.merchantId,
        amount,
        type: 'WALLET_TOPUP',
        direction: 'CREDIT',
        status: 'PENDING',
        externalTransactionId: paymentIntent.id,
        correlationId: paymentIntent.id,
        metadata: {
          stripePaymentIntentId: paymentIntent.id,
          paymentStatus: paymentIntent.status,
          createdAt: new Date().toISOString(),
        },
      },
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    })
  } catch (error: any) {
    console.error('Create payment intent error:', error)
    return NextResponse.json(
      { 
        error: error.message || 'Internal server error',
        type: error.type || 'api_error'
      },
      { status: error.statusCode || 500 }
    )
  }
}

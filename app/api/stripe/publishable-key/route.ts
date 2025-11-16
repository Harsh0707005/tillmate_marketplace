import { NextResponse } from 'next/server'
import { getStripeConfig } from '@/lib/stripe-config'

export async function GET() {
  try {
    const config = await getStripeConfig()
    return NextResponse.json({ publishableKey: config.publishableKey })
  } catch (error: any) {
    console.error('Error fetching Stripe publishable key:', error)
    return NextResponse.json(
      { error: 'Stripe configuration is not set up. Please contact the administrator.' },
      { status: 503 }
    )
  }
}


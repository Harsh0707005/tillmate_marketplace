import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';

export async function POST(request: Request) {
  try {
    const { amount, currency = 'usd', metadata = {} } = await request.json();
    
    // Validate the amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      console.error('Invalid amount:', amount);
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      );
    }

    const stripe = await getStripeServer();
    
    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        ...metadata,
        integration_check: 'accept_a_payment',
      },
    });

    if (!paymentIntent.client_secret) {
      throw new Error('Failed to create payment intent: No client secret');
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error: any) {
    console.error('Error creating payment intent:', error);
    return NextResponse.json(
      { 
        error: error.message || 'Internal server error',
        type: error.type || 'api_error'
      },
      { status: error.statusCode || 500 }
    );
  }
}

// Add TypeScript type for the request body
type CreatePaymentIntentRequest = {
  amount: number;
  currency?: string;
  metadata?: Record<string, any>;
};

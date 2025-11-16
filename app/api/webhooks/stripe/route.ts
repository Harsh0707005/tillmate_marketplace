import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getStripeServer } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';
import { placeGiftCardOrder, fetchGiftCardByTransactionId } from '@/lib/valuetopup';

// This is your Stripe webhook secret for verifying the webhook signature
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

// Helper to read the raw body as text
async function getRawBody(readable: any): Promise<Buffer> {
  const chunks = [];
  for await (const chunk of readable) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export async function POST(req: Request) {
  try {
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not set');
    }

    // Get the raw body as text
    const rawBody = await getRawBody(req.body);
    const signature = headers().get('stripe-signature');

    if (!signature) {
      return new NextResponse('No signature', { status: 400 });
    }

    const stripe = getStripeServer();
    let event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: any) {
      console.error(`Webhook signature verification failed: ${err.message}`);
      return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as any;
        console.log('Checkout session completed:', session.id);

        // Handle wallet top-up
        if (session.metadata?.type === 'wallet_topup') {
          try {
            const merchantId = parseInt(session.metadata.merchantId);
            const amount = parseFloat(session.metadata.amount);

            // Update merchant wallet
            await (prisma as any).merchant.update({
              where: { id: merchantId },
              data: {
                wallet: {
                  increment: amount,
                },
              },
            });

            // Create transaction record
            await (prisma as any).transaction.create({
              data: {
                merchantId,
                amount,
                type: 'WALLET_TOPUP',
                direction: 'CREDIT',
                status: 'SUCCESS',
                externalTransactionId: session.id,
                correlationId: session.id,
                metadata: {
                  stripeSessionId: session.id,
                  paymentMethod: session.payment_method_types?.[0] || 'unknown',
                },
              },
            });

            console.log(`Wallet top-up successful: Merchant ${merchantId} +$${amount}`);
          } catch (e: any) {
            console.error('Wallet top-up error:', e);
          }
        }
        break;

      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as any;
        console.log('PaymentIntent was successful!', paymentIntent?.id);

        try {
          const paymentIntentId: string = paymentIntent.id;
          const amount = (paymentIntent.amount_received || paymentIntent.amount) / 100;
          const paymentType = paymentIntent.metadata?.type;

          // Handle wallet top-up
          if (paymentType === 'wallet_topup') {
            try {
              const merchantId = parseInt(paymentIntent.metadata.merchantId);

              // Check if transaction already exists (created when payment intent was created)
              const existingTransaction = await (prisma as any).transaction.findFirst({
                where: {
                  merchantId,
                  externalTransactionId: paymentIntentId,
                  type: 'WALLET_TOPUP',
                },
              });

              // Only update wallet if transaction doesn't exist or is still pending
              if (!existingTransaction || existingTransaction.status === 'PENDING') {
                // Update merchant wallet
                await (prisma as any).merchant.update({
                  where: { id: merchantId },
                  data: {
                    wallet: {
                      increment: amount,
                    },
                  },
                });

                if (existingTransaction) {
                  // Update existing transaction
                  await (prisma as any).transaction.update({
                    where: { id: existingTransaction.id },
                    data: {
                      status: 'SUCCESS',
                      metadata: {
                        ...(existingTransaction.metadata as any || {}),
                        stripePaymentIntentId: paymentIntentId,
                        paymentMethod: paymentIntent.payment_method_types?.[0] || 'unknown',
                        webhookProcessedAt: new Date().toISOString(),
                      },
                    },
                  });
                } else {
                  // Create new transaction record (fallback if somehow missing)
                  await (prisma as any).transaction.create({
                    data: {
                      merchantId,
                      amount,
                      type: 'WALLET_TOPUP',
                      direction: 'CREDIT',
                      status: 'SUCCESS',
                      externalTransactionId: paymentIntentId,
                      correlationId: paymentIntentId,
                      metadata: {
                        stripePaymentIntentId: paymentIntentId,
                        paymentMethod: paymentIntent.payment_method_types?.[0] || 'unknown',
                        webhookProcessedAt: new Date().toISOString(),
                      },
                    },
                  });
                }

                console.log(`Wallet top-up successful: Merchant ${merchantId} +$${amount}`);
              } else {
                console.log(`Wallet top-up already processed for transaction ${existingTransaction.id}`);
              }
            } catch (e: any) {
              console.error('Wallet top-up error:', e);
            }
          } else {
            // Handle gift card order (existing flow)
            const currency: string = (paymentIntent.currency || 'usd').toUpperCase();
            const skuId = Number(paymentIntent.metadata?.giftCardSkuId || 0);
            const correlationId = paymentIntentId;

            // Upsert DB record to track status
            await (prisma as any).giftCardOrder.upsert({
              where: { id: paymentIntentId },
              create: {
                id: paymentIntentId,
                clientSecret: paymentIntent.client_secret || null,
                skuId,
                amount,
                currency,
                correlationId,
                status: 'ordering',
              },
              update: {
                clientSecret: paymentIntent.client_secret || null,
                skuId,
                amount,
                currency,
                correlationId,
                status: 'ordering',
              },
            })

            // Place the gift card order with external API
            const orderRes = await placeGiftCardOrder({
              skuId,
              amount,
              correlationId,
              transactionCurrencyCode: currency,
              recipient: paymentIntent.receipt_email || '',
            })

            let responsePayload: any = orderRes
            const txId = orderRes?.payLoad?.transactionId
            // Optionally fetch details by transaction id if separate
            if (txId) {
              try {
                const fetchRes = await fetchGiftCardByTransactionId(txId)
                responsePayload = { ...orderRes, fetched: fetchRes }
              } catch (e) {
                console.warn('Fetch by transactionId failed, continuing with order response')
              }
            }

            await (prisma as any).giftCardOrder.update({
              where: { id: paymentIntentId },
              data: {
                status: 'succeeded',
                response: responsePayload,
              },
            })
          }
        } catch (e: any) {
          console.error('Payment processing error:', e)
          // Mark as failed only for gift card orders
          if (paymentIntent.metadata?.type !== 'wallet_topup') {
            try {
              await (prisma as any).giftCardOrder.update({
                where: { id: (event.data.object as any).id },
                data: { status: 'failed' },
              })
            } catch {}
          }
        }
        break;
      case 'payment_intent.payment_failed':
        const paymentFailed = event.data.object as any;
        console.log('Payment failed', paymentFailed?.id);
        try {
          await (prisma as any).giftCardOrder.upsert({
            where: { id: paymentFailed.id },
            create: {
              id: paymentFailed.id,
              clientSecret: paymentFailed.client_secret || null,
              skuId: Number(paymentFailed.metadata?.giftCardSkuId || 0),
              amount: (paymentFailed.amount || 0) / 100,
              currency: (paymentFailed.currency || 'USD').toUpperCase(),
              correlationId: paymentFailed.id,
              status: 'failed',
            },
            update: { status: 'failed' },
          })
        } catch {}
        break;
      // ... handle other event types
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    // Return a 200 response to acknowledge receipt of the event
    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Webhook handler failed', details: error.message }),
      { status: 500 }
    );
  }
}

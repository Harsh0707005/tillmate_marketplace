import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const paymentIntent = url.searchParams.get('payment_intent') || url.searchParams.get('id')
    if (!paymentIntent) return NextResponse.json({ error: 'Missing payment_intent' }, { status: 400 })

    const order = await (prisma as any).giftCardOrder.findUnique({ where: { id: paymentIntent } })
    if (!order) return NextResponse.json({ status: 'not_found' }, { status: 404 })

    // Extract useful details from response JSON
    const response = order.response || {}
    const payload = response?.payLoad || response?.fetched?.payLoad || {}

    const details = payload.giftCardDetail || payload || {}
    const product = payload.product || {}

    return NextResponse.json({
      status: order.status,
      amount: order.amount,
      currency: order.currency,
      skuId: order.skuId,
      transactionId: payload.transactionId || null,
      productName: product.productName || null,
      cardNumber: details.cardNumber || null,
      pin: details.pin || (payload.pins?.[0]?.pinNumber ?? null),
      expirationDate: details.expirationDate || null,
      certificateLink: details.certificateLink || null,
      raw: response,
    })
  } catch (e: any) {
    console.error('Orders GET failed', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

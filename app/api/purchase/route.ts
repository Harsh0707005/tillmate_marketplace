import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    // body: { skuId, amount, phone }
    // TODO: Call external purchase API. For now simulate success.
  const reference = `TEST-${Date.now()}`
  // Simulate payment URL (in real integration this would come from payment gateway)
  const paymentUrl = `/payment/success?ref=${reference}`
  return NextResponse.json({ success: true, reference, paymentUrl })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Purchase failed' }, { status: 500 })
  }
}

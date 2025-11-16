import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getPPNConfig, getAuthHeader } from '@/lib/ppn-config'

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const productId = url.searchParams.get('productId')

    if (!productId) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'Product ID is required', payLoad: null },
        { status: 400 }
      )
    }

    const config = await getPPNConfig()
    const res = await fetch(`${config.baseUrl}/api/v2/catalog/skus?productId=${productId}`, {
      headers: {
        Authorization: getAuthHeader(config.username, config.password),
        'Content-Type': 'application/json',
      },
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`SKUs API failed: ${res.status} ${text}`)
    }

    const json = await res.json()

    return NextResponse.json({
      responseCode: json.responseCode || '000',
      responseMessage: json.responseMessage || 'Success',
      payLoad: json.payLoad || [],
    })
  } catch (error: any) {
    console.error('Topup SKUs error:', error)
    // Check if it's a PPN config error
    if (error.message && error.message.includes('PPN configuration')) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'We cannot display this at the moment, please try again later.', payLoad: null },
        { status: 503 }
      )
    }
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch SKUs', payLoad: null },
      { status: 500 }
    )
  }
}


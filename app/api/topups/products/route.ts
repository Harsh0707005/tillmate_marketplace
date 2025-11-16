import { NextResponse } from 'next/server'
import { getPPNConfig, getAuthHeader } from '@/lib/ppn-config'

const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

declare global { 
  var __TOPUP_PRODUCTS_CACHE__: { data: any[]; ts: number } | undefined 
}

async function fetchProducts() {
  const config = await getPPNConfig()
  const res = await fetch(`${config.baseUrl}/api/v2/catalog/getproducts?categoryId=2`, {
    headers: {
      Authorization: getAuthHeader(config.username, config.password),
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Products API failed: ${res.status} ${text}`)
  }

  const json = await res.json()
  return json.payLoad || []
}

export async function GET() {
  try {
    // Check PPN config first - if missing, clear cache and return error
    try {
      await getPPNConfig()
    } catch (ppnError: any) {
      // Clear cache if PPN config is missing
      global.__TOPUP_PRODUCTS_CACHE__ = undefined
      if (ppnError.message && ppnError.message.includes('PPN configuration')) {
        return NextResponse.json(
          { responseCode: 'ERROR', responseMessage: 'We cannot display this at the moment, please try again later.', payLoad: [] },
          { status: 503 }
        )
      }
      throw ppnError
    }

    // Use cache only if PPN config is valid
    if (!global.__TOPUP_PRODUCTS_CACHE__ || Date.now() - global.__TOPUP_PRODUCTS_CACHE__.ts > CACHE_DURATION) {
      const data = await fetchProducts()
      global.__TOPUP_PRODUCTS_CACHE__ = { data, ts: Date.now() }
    }

    return NextResponse.json({
      responseCode: '000',
      responseMessage: 'Success',
      payLoad: global.__TOPUP_PRODUCTS_CACHE__.data,
    })
  } catch (error: any) {
    console.error('Topup products error:', error)
    // Check if it's a PPN config error
    if (error.message && error.message.includes('PPN configuration')) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'We cannot display this at the moment, please try again later.', payLoad: [] },
        { status: 503 }
      )
    }
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch products', payLoad: [] },
      { status: 500 }
    )
  }
}


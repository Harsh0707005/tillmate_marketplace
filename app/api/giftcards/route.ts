import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getPPNConfig, getAuthHeader } from '@/lib/ppn-config'

type Cached = { data: any[]; ts: number }
let cache: Cached | null = null
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

async function fetchExternal() {
  const config = await getPPNConfig()
  const res = await fetch(`${config.baseUrl}/api/v2/catalog/skus/giftcards`, {
    headers: {
      Authorization: getAuthHeader(config.username, config.password),
      'Content-Type': 'application/json',
    },
  })
  if (!res.ok) throw new Error('External API error')
  const json = await res.json()
  return json.payLoad || []
}

export async function GET(req: NextRequest) {
  try {
    // Check PPN config first - if missing, clear cache and return error
    try {
      await getPPNConfig()
    } catch (ppnError: any) {
      // Clear cache if PPN config is missing
      cache = null
      if (ppnError.message && ppnError.message.includes('PPN configuration')) {
        return NextResponse.json({ 
          responseCode: 'ERROR', 
          responseMessage: 'We cannot display this at the moment, please try again later.', 
          payLoad: [] 
        }, { status: 503 })
      }
      throw ppnError
    }

    const url = new URL(req.url)
    const page = Number(url.searchParams.get('page') || '1')
    const limit = Math.min(Number(url.searchParams.get('limit') || '20'), 100)
    const countryCode = (url.searchParams.get('countryCode') || '').toUpperCase()

    // Use cache only if PPN config is valid
    if (!cache || Date.now() - cache.ts > CACHE_DURATION) {
      const data = await fetchExternal()
      cache = { data, ts: Date.now() }
    }

    const all = cache.data

    // Optional country filter
    const filteredByCountry = countryCode
      ? all.filter((c: any) => (c.countryCode || '').toUpperCase() === countryCode)
      : all

    const start = (page - 1) * limit
    const paginated = filteredByCountry.slice(start, start + limit)
    const total = filteredByCountry.length
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({ responseCode: 'SUCCESS', responseMessage: 'OK', payLoad: paginated, pagination: { page, limit, totalCards: total, totalPages, hasNextPage: page < totalPages } })
  } catch (err: any) {
    console.error('Gift cards fetch error:', err)
    // Check if it's a PPN config error
    if (err.message && err.message.includes('PPN configuration')) {
      return NextResponse.json({ 
        responseCode: 'ERROR', 
        responseMessage: 'We cannot display this at the moment, please try again later.', 
        payLoad: [] 
      }, { status: 503 })
    }
    return NextResponse.json({ responseCode: 'ERROR', responseMessage: 'Failed to fetch', payLoad: [] }, { status: 500 })
  }
}

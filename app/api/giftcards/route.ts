import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
type Cached = { data: any[]; ts: number }
let cache: Cached | null = null
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

const EXTERNAL = 'https://sandbox.valuetopup.com/api/v2/catalog/skus/giftcards'

async function fetchExternal() {
  const username = process.env.API_BASIC_AUTH_USERNAME
  const password = process.env.API_BASIC_AUTH_PASSWORD
  if (!username || !password) {
    throw new Error('Missing API credentials in environment (set API_BASIC_AUTH_USERNAME and API_BASIC_AUTH_PASSWORD)')
  }
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  const res = await fetch(EXTERNAL, { headers: { Authorization: `Basic ${token}`, 'Content-Type': 'application/json' } })
  if (!res.ok) throw new Error('External API error')
  const json = await res.json()
  return json.payLoad || []
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const page = Number(url.searchParams.get('page') || '1')
    const limit = Math.min(Number(url.searchParams.get('limit') || '20'), 100)
    const countryCode = (url.searchParams.get('countryCode') || '').toUpperCase()

    if (!process.env.API_BASIC_AUTH_USERNAME || !process.env.API_BASIC_AUTH_PASSWORD) {
      console.error('Missing API credentials in environment')
      return NextResponse.json({ responseCode: 'ERROR', responseMessage: 'Server misconfiguration: missing API credentials', payLoad: [] }, { status: 500 })
    }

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
  } catch (err) {
    console.error(err)
    return NextResponse.json({ responseCode: 'ERROR', responseMessage: 'Failed to fetch', payLoad: [] }, { status: 500 })
  }
}

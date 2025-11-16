import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getPPNConfig, getAuthHeader } from '@/lib/ppn-config'

type CachedCountries = { data: any[]; ts: number }

let countriesCache: CachedCountries | null = null
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

async function fetchExternalCountries() {
  const config = await getPPNConfig()
  const res = await fetch(`${config.baseUrl}/api/v2/catalog/countries`, {
    headers: {
      Authorization: getAuthHeader(config.username, config.password),
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Countries API failed: ${res.status} ${text}`)
  }

  const json = await res.json()
  return json.payLoad || []
}

export async function GET(_req: NextRequest) {
  try {
    // Check PPN config first - if missing, clear cache and return error
    try {
      await getPPNConfig()
    } catch (ppnError: any) {
      // Clear cache if PPN config is missing
      countriesCache = null
      if (ppnError.message && ppnError.message.includes('PPN configuration')) {
        return NextResponse.json(
          { responseCode: 'ERROR', responseMessage: 'We cannot display this at the moment, please try again later.', payLoad: [] },
          { status: 503 }
        )
      }
      throw ppnError
    }

    // Use cache only if PPN config is valid
    if (!countriesCache || Date.now() - countriesCache.ts > CACHE_DURATION) {
      const data = await fetchExternalCountries()
      countriesCache = { data, ts: Date.now() }
    }

    return NextResponse.json({
      responseCode: 'SUCCESS',
      responseMessage: 'OK',
      payLoad: countriesCache.data,
    })
  } catch (err: any) {
    console.error('Countries API error:', err)
    // Check if it's a PPN config error
    if (err.message && err.message.includes('PPN configuration')) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'We cannot display this at the moment, please try again later.', payLoad: [] },
        { status: 503 }
      )
    }
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch countries', payLoad: [] },
      { status: 500 }
    )
  }
}



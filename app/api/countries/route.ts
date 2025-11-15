import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

type CachedCountries = { data: any[]; ts: number }

let countriesCache: CachedCountries | null = null
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

const EXTERNAL = 'https://sandbox.valuetopup.com/api/v2/catalog/countries'

function getAuthHeader() {
  const username = process.env.API_BASIC_AUTH_USERNAME
  const password = process.env.API_BASIC_AUTH_PASSWORD
  if (!username || !password) {
    throw new Error('Missing API credentials in environment (set API_BASIC_AUTH_USERNAME and API_BASIC_AUTH_PASSWORD)')
  }
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  return `Basic ${token}`
}

async function fetchExternalCountries() {
  const res = await fetch(EXTERNAL, {
    headers: {
      Authorization: getAuthHeader(),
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
    if (!process.env.API_BASIC_AUTH_USERNAME || !process.env.API_BASIC_AUTH_PASSWORD) {
      console.error('Missing API credentials in environment')
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'Server misconfiguration: missing API credentials', payLoad: [] },
        { status: 500 }
      )
    }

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
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch countries', payLoad: [] },
      { status: 500 }
    )
  }
}



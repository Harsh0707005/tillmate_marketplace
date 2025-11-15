import { NextResponse } from 'next/server'

const BASE_URL = 'https://sandbox.valuetopup.com'
const CACHE_DURATION = 60 * 60 * 1000 // 1 hour

declare global { 
  var __TOPUP_PRODUCTS_CACHE__: { data: any[]; ts: number } | undefined 
}

function getAuthHeader() {
  const username = process.env.API_BASIC_AUTH_USERNAME
  const password = process.env.API_BASIC_AUTH_PASSWORD
  if (!username || !password) throw new Error('Missing API credentials')
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  return `Basic ${token}`
}

async function fetchProducts() {
  const res = await fetch(`${BASE_URL}/api/v2/catalog/getproducts?categoryId=2`, {
    headers: {
      Authorization: getAuthHeader(),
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
    if (!process.env.API_BASIC_AUTH_USERNAME || !process.env.API_BASIC_AUTH_PASSWORD) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'Server misconfiguration', payLoad: [] },
        { status: 500 }
      )
    }

    // Use cache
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
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch products', payLoad: [] },
      { status: 500 }
    )
  }
}


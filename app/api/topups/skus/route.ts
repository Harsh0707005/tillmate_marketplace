import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const BASE_URL = 'https://sandbox.valuetopup.com'

function getAuthHeader() {
  const username = process.env.API_BASIC_AUTH_USERNAME
  const password = process.env.API_BASIC_AUTH_PASSWORD
  if (!username || !password) throw new Error('Missing API credentials')
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  return `Basic ${token}`
}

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

    if (!process.env.API_BASIC_AUTH_USERNAME || !process.env.API_BASIC_AUTH_PASSWORD) {
      return NextResponse.json(
        { responseCode: 'ERROR', responseMessage: 'Server misconfiguration', payLoad: null },
        { status: 500 }
      )
    }

    const res = await fetch(`${BASE_URL}/api/v2/catalog/skus?productId=${productId}`, {
      headers: {
        Authorization: getAuthHeader(),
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
    return NextResponse.json(
      { responseCode: 'ERROR', responseMessage: 'Failed to fetch SKUs', payLoad: null },
      { status: 500 }
    )
  }
}


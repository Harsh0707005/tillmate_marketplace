type OrderRequest = {
  skuId: number
  amount: number
  correlationId: string
  firstName?: string
  lastName?: string
  recipient?: string
  transactionCurrencyCode?: string
  additionalInfos?: { name: string; value: string }[]
}

const BASE_URL = 'https://sandbox.valuetopup.com'

function getAuthHeader() {
  const username = process.env.API_BASIC_AUTH_USERNAME
  const password = process.env.API_BASIC_AUTH_PASSWORD
  if (!username || !password) throw new Error('Missing API credentials for ValueTopUp')
  const token = Buffer.from(`${username}:${password}`).toString('base64')
  return `Basic ${token}`
}

export async function placeGiftCardOrder(req: OrderRequest) {
  const res = await fetch(`${BASE_URL}/api/v2/transaction/giftcard/order`, {
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      skuId: req.skuId,
      amount: req.amount,
      correlationId: req.correlationId,
      firstName: req.firstName || '',
      lastName: req.lastName || '',
      recipient: req.recipient || '',
      transactionCurrencyCode: req.transactionCurrencyCode || 'USD',
      additionalInfos: req.additionalInfos || [],
    }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Order API failed: ${res.status} ${text}`)
  }
  const json = await res.json()
  return json
}

export async function fetchGiftCardByTransactionId(id: string | number) {
  const res = await fetch(`${BASE_URL}/api/v2/transaction/giftcard/fetch/${id}`, {
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Fetch API failed: ${res.status} ${text}`)
  }
  const json = await res.json()
  return json
}

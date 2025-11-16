import { getPPNConfig, getAuthHeader } from './ppn-config'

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

export async function placeGiftCardOrder(req: OrderRequest) {
  const config = await getPPNConfig()
  const res = await fetch(`${config.baseUrl}/api/v2/transaction/giftcard/order`, {
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(config.username, config.password),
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
  const config = await getPPNConfig()
  const res = await fetch(`${config.baseUrl}/api/v2/transaction/giftcard/fetch/${id}`, {
    headers: {
      'Authorization': getAuthHeader(config.username, config.password),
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

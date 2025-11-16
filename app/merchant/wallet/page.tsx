'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { Elements, useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js'
import { getStripe } from '@/lib/stripe'

// Checkout Form Component for embedded payment
const TopUpCheckoutForm = ({
  amount,
  onSuccess,
  onError,
  clientSecret,
}: {
  amount: number
  onSuccess: () => void
  onError: (message: string) => void
  clientSecret: string
}) => {
  const stripe = useStripe()
  const elements = useElements()
  const [isProcessing, setIsProcessing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!stripe || !elements) {
      setMessage('Payment system is not ready. Please try again.')
      return
    }

    setIsProcessing(true)
    setMessage(null)

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/merchant/wallet`,
        },
        redirect: 'if_required',
      })

      const { error, paymentIntent } = result as any
      if (error) throw error

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        onSuccess()
      } else {
        setMessage('Payment is being processed...')
      }
    } catch (err: any) {
      console.error('Payment error:', err)
      const errorMessage = err.message || 'An error occurred during payment'
      setMessage(errorMessage)
      onError(errorMessage)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <PaymentElement />
      </div>
      
      {message && (
        <div className="text-red-500 text-sm">{message}</div>
      )}
      
      <div className="flex justify-end space-x-3 pt-4">
        <button
          type="submit"
          className="px-6 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          disabled={!stripe || isProcessing}
        >
          {isProcessing ? 'Processing...' : `Add $${amount.toFixed(2)}`}
        </button>
      </div>
    </form>
  )
}

export default function MerchantWalletPage() {
  const router = useRouter()
  const [merchant, setMerchant] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [topupAmount, setTopupAmount] = useState('100')
  const [topupLoading, setTopupLoading] = useState(false)
  const [transactions, setTransactions] = useState<any[]>([])
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const stripePromise = getStripe()

  useEffect(() => {
    fetchMerchant()
    fetchTransactions()
  }, [])

  const fetchMerchant = async () => {
    try {
      const res = await fetch('/api/merchant/me')
      if (res.ok) {
        const data = await res.json()
        setMerchant(data.merchant)
      } else {
        router.push('/merchant/login')
      }
    } catch (error) {
      console.error('Failed to fetch merchant:', error)
      router.push('/merchant/login')
    } finally {
      setLoading(false)
    }
  }

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/transactions')
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.transactions || [])
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    }
  }

  const handleTopup = async () => {
    const amount = parseFloat(topupAmount)
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    setTopupLoading(true)
    try {
      const res = await fetch('/api/wallet/topup/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      })

      if (res.ok) {
        const data = await res.json()
        setClientSecret(data.clientSecret)
        setShowPaymentForm(true)
      } else {
        const error = await res.json()
        alert(error.error || 'Failed to initialize payment')
      }
    } catch (error) {
      console.error('Top-up error:', error)
      alert('Failed to initiate top-up')
    } finally {
      setTopupLoading(false)
    }
  }

  const handlePaymentSuccess = () => {
    alert('Wallet top-up successful!')
    setShowPaymentForm(false)
    setClientSecret(null)
    setTopupAmount('100')
    // Refresh merchant and transactions
    fetchMerchant()
    fetchTransactions()
  }

  const handleLogout = async () => {
    await fetch('/api/merchant/logout', { method: 'POST' })
    router.push('/merchant/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto p-4">
          <div className="text-center py-10">Loading...</div>
        </div>
      </div>
    )
  }

  if (!merchant) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Merchant Wallet</h1>
          <div className="flex items-center gap-4">
            <Link
              href="/physical"
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
            >
              Browse Physical Items
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Merchant Info Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Account Information</h2>
          <div className="space-y-2">
            <p><span className="font-medium">Name:</span> {merchant.name}</p>
            <p><span className="font-medium">Email:</span> {merchant.email}</p>
            <p className="text-2xl font-bold text-green-600 mt-4">
              Wallet Balance: ${merchant.wallet.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Top-up Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Top-Up Wallet</h2>
          
          {!showPaymentForm ? (
            <div>
              <div className="flex gap-4 mb-4">
                <input
                  type="number"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  placeholder="Amount ($)"
                  className="flex-1 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  min="1"
                  step="1"
                />
                <button
                  onClick={handleTopup}
                  disabled={topupLoading}
                  className="px-6 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                >
                  {topupLoading ? 'Loading...' : 'Proceed to Payment'}
                </button>
              </div>
              <p className="text-sm text-gray-500">
                Enter the amount you want to add to your wallet
              </p>
            </div>
          ) : (
            <div>
              <div className="mb-4 pb-4 border-b">
                <p className="text-lg font-semibold">
                  Top-up Amount: ${parseFloat(topupAmount).toFixed(2)}
                </p>
                <button
                  onClick={() => {
                    setShowPaymentForm(false)
                    setClientSecret(null)
                  }}
                  className="text-sm text-gray-600 hover:underline mt-2"
                >
                  ← Change amount
                </button>
              </div>
              
              {clientSecret && (
                <Elements 
                  key={clientSecret}
                  stripe={stripePromise}
                  options={{
                    clientSecret,
                    appearance: { theme: 'stripe' },
                  }}
                >
                  <TopUpCheckoutForm
                    amount={parseFloat(topupAmount)}
                    onSuccess={handlePaymentSuccess}
                    onError={(msg) => console.error(msg)}
                    clientSecret={clientSecret}
                  />
                </Elements>
              )}
            </div>
          )}
        </div>

        {/* Transactions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Transaction History</h2>
          {transactions.length === 0 ? (
            <p className="text-gray-500">No transactions yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Date</th>
                    <th className="text-left py-2">Type</th>
                    <th className="text-left py-2">Details</th>
                    <th className="text-right py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-b">
                      <td className="py-2 text-sm">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            tx.type === 'Top-Up'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-2 text-sm">
                        {tx.type === 'Send' ? (
                          <>
                            <div>{tx.giftCardName}</div>
                            <div className="text-gray-500 text-xs">
                              To: {tx.recipient}
                            </div>
                          </>
                        ) : (
                          'Wallet Top-Up'
                        )}
                      </td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          tx.type === 'Top-Up'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {tx.type === 'Top-Up' ? '+' : '-'}$
                        {tx.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

       
      </div>
    </div>
  )
}

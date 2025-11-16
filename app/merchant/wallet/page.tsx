'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { Elements, useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js'
import { getStripeClient } from '@/lib/stripe'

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
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null)
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'pending' | 'success' | 'failed'>('idle')
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null)

  useEffect(() => {
    getStripeClient().then(setStripePromise).catch(console.error)
  }, [])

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
        setPaymentIntentId(data.paymentIntentId || null)
        setShowPaymentForm(true)
        setPaymentStatus('idle')
        setPaymentError(null)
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

  const checkPaymentStatus = async (intentId: string, retries = 0, initialWalletBalance?: number) => {
    const maxRetries = 10 // Check for up to 30 seconds (3s * 10)
    const delay = 3000 // 3 seconds between checks

    try {
      // Get current wallet balance to compare
      const merchantRes = await fetch('/api/merchant/me')
      const merchantData = merchantRes.ok ? await merchantRes.json() : null
      const currentWalletBalance = merchantData?.merchant?.wallet || 0

      // If this is the first check, store initial balance
      if (retries === 0 && initialWalletBalance === undefined) {
        initialWalletBalance = currentWalletBalance
      }

      const res = await fetch('/api/wallet/topup/check-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentIntentId: intentId }),
      })

      if (res.ok) {
        const data = await res.json()
        
        // Only show success if:
        // 1. Status is SUCCESS AND
        // 2. Wallet balance actually increased (webhook processed it)
        const walletUpdated = data.walletBalance !== undefined && 
          (data.walletBalance > (initialWalletBalance || 0) || 
           currentWalletBalance > (initialWalletBalance || 0))

        if (data.status === 'SUCCESS' && walletUpdated) {
          // Webhook was received and wallet was updated
          setPaymentStatus('success')
          setPaymentError(null)
          // Refresh merchant and transactions
          fetchMerchant()
          fetchTransactions()
          // Close form after a delay
          setTimeout(() => {
            setShowPaymentForm(false)
            setClientSecret(null)
            setPaymentIntentId(null)
            setTopupAmount('100')
            setPaymentStatus('idle')
          }, 2000)
          return
        } else if (data.status === 'PENDING_WEBHOOK') {
          // Payment succeeded but webhook hasn't been received yet
          if (retries < maxRetries) {
            setPaymentStatus('pending')
            setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
            return
          } else {
            // Timeout - webhook not received
            setPaymentStatus('failed')
            setPaymentError(
              'Payment was successful but webhook confirmation was not received. ' +
              'Your wallet will be updated once the webhook is processed. ' +
              'If this issue persists, please contact support with payment ID: ' + intentId
            )
            return
          }
        } else if (data.status === 'SUCCESS' && !walletUpdated) {
          // Transaction marked as success but wallet not updated - this shouldn't happen
          if (retries < maxRetries) {
            setPaymentStatus('pending')
            setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
            return
          } else {
            setPaymentStatus('failed')
            setPaymentError(
              'Payment was successful but wallet was not updated. ' +
              'Please contact support with your payment ID: ' + intentId
            )
            return
          }
        } else if (data.status === 'FAILED') {
          setPaymentStatus('failed')
          setPaymentError('Payment failed. Please try again.')
          return
        } else if (data.status === 'PENDING' && retries < maxRetries) {
          // Still pending, check again
          setPaymentStatus('pending')
          setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
          return
        } else if (retries >= maxRetries) {
          // Timeout - webhook didn't arrive
          setPaymentStatus('failed')
          setPaymentError(
            'Payment was successful but confirmation is delayed. ' +
            'Your wallet will be updated shortly. If the issue persists, please contact support.'
          )
        }
      } else {
        if (retries < maxRetries) {
          setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
        } else {
          setPaymentStatus('failed')
          setPaymentError('Unable to verify payment status. Please contact support.')
        }
      }
    } catch (error) {
      console.error('Error checking payment status:', error)
      if (retries < maxRetries) {
        setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
      } else {
        setPaymentStatus('failed')
        setPaymentError('Unable to verify payment status. Please contact support.')
      }
    }
  }

  const handlePaymentSuccess = async () => {
    setPaymentStatus('processing')
    setPaymentError(null)
    
    // Get initial wallet balance before checking status
    let initialBalance: number | undefined
    try {
      const merchantRes = await fetch('/api/merchant/me')
      if (merchantRes.ok) {
        const merchantData = await merchantRes.json()
        initialBalance = merchantData?.merchant?.wallet || 0
      }
    } catch (error) {
      console.error('Failed to get initial wallet balance:', error)
    }
    
    // Start checking payment status
    if (paymentIntentId) {
      checkPaymentStatus(paymentIntentId, 0, initialBalance)
    } else {
      // Fallback: just refresh and show success message
      setTimeout(() => {
        fetchMerchant()
        fetchTransactions()
        setShowPaymentForm(false)
        setClientSecret(null)
        setTopupAmount('100')
        setPaymentStatus('idle')
      }, 2000)
    }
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
                  {paymentStatus === 'processing' || paymentStatus === 'pending' ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">
                        {paymentStatus === 'processing' 
                          ? 'Processing payment...' 
                          : 'Waiting for payment confirmation...'}
                      </p>
                      <p className="text-sm text-gray-500 mt-2">
                        This may take a few moments
                      </p>
                    </div>
                  ) : paymentStatus === 'success' ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <p className="text-lg font-semibold text-green-600">Payment Successful!</p>
                      <p className="text-sm text-gray-600 mt-2">Your wallet has been updated</p>
                    </div>
                  ) : paymentStatus === 'failed' ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                      <p className="text-lg font-semibold text-red-600">Payment Issue</p>
                      {paymentError && (
                        <p className="text-sm text-gray-600 mt-2 max-w-md mx-auto">{paymentError}</p>
                      )}
                      <button
                        onClick={() => {
                          setShowPaymentForm(false)
                          setClientSecret(null)
                          setPaymentIntentId(null)
                          setPaymentStatus('idle')
                          setPaymentError(null)
                        }}
                        className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                      >
                        Try Again
                      </button>
                    </div>
                  ) : (
                    <TopUpCheckoutForm
                      amount={parseFloat(topupAmount)}
                      onSuccess={handlePaymentSuccess}
                      onError={(msg) => {
                        setPaymentError(msg)
                        setPaymentStatus('failed')
                      }}
                      clientSecret={clientSecret}
                    />
                  )}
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
                            tx.type === 'WALLET_TOPUP'
                              ? 'bg-green-100 text-green-800'
                              : tx.type === 'GIFT_CARD'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {tx.type === 'WALLET_TOPUP'
                            ? 'Wallet Top-Up'
                            : tx.type === 'GIFT_CARD'
                            ? 'Gift Card'
                            : tx.type === 'MOBILE_TOPUP'
                            ? 'Mobile Topup'
                            : tx.type}
                        </span>
                      </td>
                      <td className="py-2 text-sm">
                        {tx.productName ? (
                          <>
                            <div>{tx.productName}</div>
                            {tx.recipientEmail && (
                              <div className="text-gray-500 text-xs">
                                To: {tx.recipientEmail}
                              </div>
                            )}
                            {tx.recipientPhone && (
                              <div className="text-gray-500 text-xs">
                                Phone: {tx.recipientPhone}
                              </div>
                            )}
                          </>
                        ) : (
                          'Wallet Top-Up'
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {tx.direction === 'CREDIT' ? (
                          <span className="font-semibold text-green-600">
                            +${tx.amount.toFixed(2)}
                          </span>
                        ) : (
                          <span className="font-semibold text-red-600">
                            -${tx.amount.toFixed(2)}
                          </span>
                        )}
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

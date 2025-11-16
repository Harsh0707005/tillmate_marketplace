"use client"

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { Elements, useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js'
import { getStripe } from '@/lib/stripe'

// TopUp Checkout Form Component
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
          return_url: `${window.location.origin}/physical/${window.location.pathname.split('/').pop()}`,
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

interface Product {
  id: number
  name: string
  image: string
  description: string
  price?: number
  category: {
    id: number
    name: string
  }
  subcategory: {
    id: number
    name: string
  }
  createdAt: string
  updatedAt: string
}

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [ordering, setOrdering] = useState(false)
  const [orderSuccess, setOrderSuccess] = useState(false)
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [showTopupModal, setShowTopupModal] = useState(false)
  const [topupAmount, setTopupAmount] = useState('')
  const [topupLoading, setTopupLoading] = useState(false)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null)
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'pending' | 'success' | 'failed'>('idle')
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [physicalEnabled, setPhysicalEnabled] = useState(true)
  const [checkingVisibility, setCheckingVisibility] = useState(true)
  const stripePromise = getStripe()

  useEffect(() => {
    checkVisibility()
  }, [])

  useEffect(() => {
    if (physicalEnabled && params.id) {
      fetchProduct(Number(params.id))
    }
    if (physicalEnabled) {
    fetchWalletBalance()
    }
  }, [params.id, physicalEnabled])

  const checkVisibility = async () => {
    try {
      const res = await fetch('/api/visibility/physical_items_enabled')
      if (res.ok) {
        const data = await res.json()
        setPhysicalEnabled(data.enabled)
      }
    } catch (error) {
      console.error('Failed to check visibility:', error)
    } finally {
      setCheckingVisibility(false)
    }
  }

  // Refresh wallet balance when confirmation modal opens
  useEffect(() => {
    if (showConfirmModal) {
      fetchWalletBalance()
    }
  }, [showConfirmModal])

  const fetchProduct = async (id: number) => {
    try {
      setLoading(true)
      setError('')
      const res = await fetch(`/api/products/${id}`)
      if (res.ok) {
        const data = await res.json()
        setProduct(data.product)
      } else if (res.status === 404) {
        setError('Product not found')
      } else {
        setError('Failed to load product')
      }
    } catch (err) {
      console.error('Failed to fetch product:', err)
      setError('Failed to load product')
    } finally {
      setLoading(false)
    }
  }

  const fetchWalletBalance = async () => {
    try {
      const res = await fetch('/api/merchant/me')
      if (res.ok) {
        const data = await res.json()
        const newBalance = data.merchant?.wallet ?? 0
        setWalletBalance(newBalance)
        return newBalance
      }
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error)
    }
    return walletBalance
  }

  const handlePlaceOrder = async () => {
    if (!product || !product.price) {
      alert('This product does not have a price set. Please contact support.')
      return
    }

    const totalPrice = (product.price || 0) * quantity
    
    // Refresh balance first to get latest value
    const refreshedBalance = await fetchWalletBalance() || walletBalance || 0

    // Check if wallet has enough balance
    if (refreshedBalance < totalPrice) {
      // Calculate minimum top-up amount (outstanding amount)
      const outstandingAmount = totalPrice - refreshedBalance
      setTopupAmount(outstandingAmount.toFixed(2))
      setShowTopupModal(true)
      return
    }

    // Show confirmation modal
    setShowConfirmModal(true)
  }

  const handleConfirmOrder = async () => {
    setShowConfirmModal(false)
    await placeOrder()
  }

  const placeOrder = async () => {
    if (!product) return

    try {
      setOrdering(true)
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          quantity: quantity,
        }),
      })

      if (res.ok) {
        setOrderSuccess(true)
        setShowTopupModal(false)
        setShowConfirmModal(false)
        await fetchWalletBalance() // Refresh balance after order
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to place order')
      }
    } catch (error) {
      console.error('Failed to place order:', error)
      alert('Failed to place order. Please try again.')
    } finally {
      setOrdering(false)
    }
  }

  const handleTopup = async () => {
    const amount = parseFloat(topupAmount)
    const minAmount = product ? ((product.price || 0) * quantity - (walletBalance || 0)) : 0
    
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount')
      return
    }

    if (amount < minAmount) {
      alert(`Minimum amount to add is $${minAmount.toFixed(2)}`)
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
    const maxRetries = 10
    const delay = 3000

    try {
      const merchantRes = await fetch('/api/merchant/me')
      const merchantData = merchantRes.ok ? await merchantRes.json() : null
      const currentWalletBalance = merchantData?.merchant?.wallet || 0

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
        const walletUpdated = data.walletBalance !== undefined && 
          (data.walletBalance > (initialWalletBalance || 0) || 
           currentWalletBalance > (initialWalletBalance || 0))

        if (data.status === 'SUCCESS' && walletUpdated) {
          setPaymentStatus('success')
          setPaymentError(null)
          // Refresh wallet balance immediately
          await fetchWalletBalance()
          // After successful top-up, refresh balance again and show confirmation modal
          setTimeout(async () => {
            // Refresh balance one more time to ensure it's up to date
            await fetchWalletBalance()
            setShowTopupModal(false)
            setClientSecret(null)
            setPaymentIntentId(null)
            setPaymentStatus('idle')
            setShowConfirmModal(true)
          }, 1000)
          return
        } else if (data.status === 'PENDING_WEBHOOK' || (data.status === 'SUCCESS' && !walletUpdated)) {
          if (retries < maxRetries) {
            setPaymentStatus('pending')
            setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
            return
          } else {
            setPaymentStatus('failed')
            setPaymentError('Payment confirmation delayed. Please try again.')
            return
          }
        } else if (data.status === 'FAILED') {
          setPaymentStatus('failed')
          setPaymentError('Payment failed. Please try again.')
          return
        } else if (data.status === 'PENDING' && retries < maxRetries) {
          setPaymentStatus('pending')
          setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
          return
        } else if (retries >= maxRetries) {
          setPaymentStatus('failed')
          setPaymentError('Payment confirmation timeout. Please contact support.')
        }
      } else {
        if (retries < maxRetries) {
          setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
        } else {
          setPaymentStatus('failed')
          setPaymentError('Unable to verify payment status.')
        }
      }
    } catch (error) {
      console.error('Error checking payment status:', error)
      if (retries < maxRetries) {
        setTimeout(() => checkPaymentStatus(intentId, retries + 1, initialWalletBalance), delay)
      } else {
        setPaymentStatus('failed')
        setPaymentError('Unable to verify payment status.')
      }
    }
  }

  const handlePaymentSuccess = async () => {
    setPaymentStatus('processing')
    setPaymentError(null)
    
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
    
    if (paymentIntentId) {
      checkPaymentStatus(paymentIntentId, 0, initialBalance)
    }
  }

  if (checkingVisibility) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!physicalEnabled) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="bg-white rounded-lg shadow-md p-8">
              <svg
                className="mx-auto h-16 w-16 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                Physical Items Temporarily Unavailable
              </h1>
              <p className="text-lg text-gray-600 mb-6">
                We're currently updating our physical items catalog. Please check back later.
              </p>
              <p className="text-sm text-gray-500">
                Thank you for your patience!
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg font-medium text-gray-900 mb-2">
              {error || 'Product not found'}
            </p>
            <Link
              href="/physical"
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              ← Back to Physical Items
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Link href="/physical" className="hover:text-indigo-600">
              Physical Items
            </Link>
            <span>/</span>
            <Link
              href={`/physical?categoryId=${product.category.id}`}
              className="hover:text-indigo-600"
            >
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="text-gray-900">{product.name}</span>
          </div>
        </nav>

        {/* Product Details */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-8">
            {/* Product Image */}
            <div className="relative">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).src =
                      'https://via.placeholder.com/600x600?text=No+Image'
                  }}
                />
              </div>
            </div>

            {/* Product Info */}
            <div className="flex flex-col">
              {/* Category Badge */}
              <div className="mb-4">
                <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 text-sm font-medium rounded-full">
                  {product.category.name} / {product.subcategory.name}
                </span>
              </div>

              {/* Product Name */}
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                {product.name}
              </h1>

              {/* Price */}
              <div className="mb-6">
                <p className="text-3xl font-bold text-indigo-600">
                  ${(product.price || 0).toFixed(2)}
                </p>
              </div>

              {/* Description */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  Description
                </h2>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>

              {/* Product Meta */}
              <div className="mt-auto pt-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium text-gray-900">Category:</span>
                    <p>{product.category.name}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">
                      Subcategory:
                    </span>
                    <p>{product.subcategory.name}</p>
                  </div>
                </div>
              </div>

              {/* Order Section */}
              {orderSuccess ? (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-800 font-medium mb-2">
                    ✓ Order placed successfully!
                  </p>
                  <p className="text-sm text-green-700">
                    Your order has been submitted and will be processed soon.
                  </p>
                  <button
                    onClick={() => {
                      setOrderSuccess(false)
                      setQuantity(1)
                    }}
                    className="mt-3 text-sm text-green-700 hover:text-green-900 underline"
                  >
                    Place another order
                  </button>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(Math.max(1, parseInt(e.target.value) || 1))
                        }
                        className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        +
                      </button>
                      <div className="ml-auto">
                        <p className="text-sm text-gray-600">Total:</p>
                        <p className="text-xl font-bold text-indigo-600">
                          ${((product.price || 0) * quantity).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <Link
                      href="/physical"
                      className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-center"
                    >
                      Back to Products
                    </Link>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={ordering}
                      className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {ordering ? 'Placing Order...' : 'Place Order'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products Section (Optional - can be added later) */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Related Products
          </h2>
          <p className="text-gray-600">
            Browse more products in{' '}
            <Link
              href={`/physical?categoryId=${product.category.id}`}
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              {product.category.name}
            </Link>
          </p>
        </div>
      </div>

      {/* Top-up Modal */}
      {showTopupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Add Money to Wallet</h2>
              <button
                onClick={() => {
                  setShowTopupModal(false)
                  setClientSecret(null)
                  setPaymentIntentId(null)
                  setPaymentStatus('idle')
                  setPaymentError(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {product && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Order Total:</p>
                <p className="text-lg font-semibold">${((product.price || 0) * quantity).toFixed(2)}</p>
                <p className="text-sm text-gray-600 mt-1">Current Balance: ${(walletBalance || 0).toFixed(2)}</p>
                <p className="text-sm text-indigo-600 mt-1">
                  Minimum to add: ${((product.price || 0) * quantity - (walletBalance || 0)).toFixed(2)}
                </p>
              </div>
            )}

            {!clientSecret ? (
              <div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount to Add ($)
                  </label>
                  <input
                    type="number"
                    value={topupAmount}
                    onChange={(e) => {
                      const val = e.target.value
                      // Allow typing freely - only validate on blur/submit
                      setTopupAmount(val)
                    }}
                    onBlur={(e) => {
                      const val = parseFloat(e.target.value)
                      const minAmount = product ? ((product.price || 0) * quantity - (walletBalance || 0)) : 0
                      if (isNaN(val) || val < minAmount) {
                        setTopupAmount(minAmount.toFixed(2))
                      }
                    }}
                    min={product ? ((product.price || 0) * quantity - (walletBalance || 0)).toFixed(2) : '0'}
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter amount"
                  />
                  {product && (
                    <p className="text-xs text-gray-500 mt-1">
                      Minimum: ${((product.price || 0) * quantity - (walletBalance || 0)).toFixed(2)}
                    </p>
                  )}
                </div>
                <button
                  onClick={handleTopup}
                  disabled={topupLoading || !topupAmount || parseFloat(topupAmount) < (product ? ((product.price || 0) * quantity - (walletBalance || 0)) : 0)}
                  className="w-full px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {topupLoading ? 'Loading...' : 'Proceed to Payment'}
                </button>
              </div>
            ) : (
              <div>
                {paymentStatus === 'processing' || paymentStatus === 'pending' ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">
                      {paymentStatus === 'processing' 
                        ? 'Processing payment...' 
                        : 'Waiting for payment confirmation...'}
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
                    <p className="text-sm text-gray-600 mt-2">Placing your order...</p>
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
                      <p className="text-sm text-gray-600 mt-2">{paymentError}</p>
                    )}
                    <button
                      onClick={() => {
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
                      onError={(msg) => {
                        setPaymentError(msg)
                        setPaymentStatus('failed')
                      }}
                      clientSecret={clientSecret}
                    />
                  </Elements>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Confirmation Modal */}
      {showConfirmModal && product && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Confirm Order</h2>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              {/* Product Info */}
              <div className="flex gap-4">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-20 h-20 object-cover rounded-lg"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).src =
                      'https://via.placeholder.com/80x80?text=No+Image'
                  }}
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{product.name}</h3>
                  <p className="text-sm text-gray-600">
                    {product.category.name} / {product.subcategory.name}
                  </p>
                </div>
              </div>

              {/* Order Details */}
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Quantity:</span>
                  <span className="font-medium">{quantity}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Unit Price:</span>
                  <span className="font-medium">${(product.price || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Current Balance:</span>
                  <span className="font-medium">${(walletBalance || 0).toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-lg text-indigo-600">
                    ${((product.price || 0) * quantity).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-1">
                  <span className="text-gray-600">Balance After Order:</span>
                  <span className="font-medium text-green-600">
                    ${((walletBalance || 0) - (product.price || 0) * quantity).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmOrder}
                  disabled={ordering}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {ordering ? 'Placing Order...' : 'Confirm Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


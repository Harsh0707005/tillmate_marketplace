"use client"

import { useState, useEffect } from 'react'

interface TopupProduct {
  productId: number
  productName: string
  countryCode: string
  operatorName: string
}

interface TopupSku {
  skuId: number
  min: {
    faceValue: number
    faceValueInWalletCurrency: number
  }
  max: {
    faceValue: number
    faceValueInWalletCurrency: number
  }
  localPhoneNumberLength?: number
  internationalCountryCode?: string[]
}

interface Props {
  product: TopupProduct | null
  isOpen: boolean
  onClose: () => void
}

export default function TopupModal({ product, isOpen, onClose }: Props) {
  const [mobile, setMobile] = useState('')
  const [amount, setAmount] = useState('')
  const [email, setEmail] = useState('')
  const [sku, setSku] = useState<TopupSku | null>(null)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Fetch SKU when product changes
  useEffect(() => {
    if (product && isOpen) {
      fetchSku()
      // Reset form
      setMobile('')
      setAmount('')
      setEmail('')
      setError('')
      setSuccess(false)
    }
  }, [product, isOpen])

  const fetchSku = async () => {
    if (!product) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/topups/skus?productId=${product.productId}`)
      const data = await res.json()

      if (res.ok && data.payLoad && data.payLoad.length > 0) {
        setSku(data.payLoad[0])
      } else {
        // Check if it's a PPN config error
        const errorMessage = data.responseMessage || data.error || 'Could not load topup details'
        if (errorMessage.includes('cannot display') || errorMessage.includes('try again later')) {
          setError('We cannot display this at the moment, please try again later.')
        } else {
          setError(errorMessage)
        }
      }
    } catch (err) {
      console.error('Fetch SKU error:', err)
      setError('We cannot display this at the moment, please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const validateForm = () => {
    if (!mobile.trim()) {
      setError('Mobile number is required')
      return false
    }

    if (!/^\d+$/.test(mobile)) {
      setError('Mobile number should contain only digits (no + or spaces)')
      return false
    }

    // Validate mobile number against SKU metadata when available
    if (sku && sku.localPhoneNumberLength && sku.internationalCountryCode && sku.internationalCountryCode.length > 0) {
      const allowedPrefixes = sku.internationalCountryCode
      const localLength = sku.localPhoneNumberLength

      const matchesAnyPrefix = allowedPrefixes.some((prefix) => {
        if (!mobile.startsWith(prefix)) return false
        const localPartLength = mobile.length - prefix.length
        return localPartLength === localLength
      })

      if (!matchesAnyPrefix) {
        const prefixesText = allowedPrefixes.join(', ')
        setError(
          `Mobile number format is invalid for this operator. It must start with one of: ${prefixesText} and have exactly ${localLength} digits after the prefix.`
        )
        return false
      }
    }

    if (!email.trim()) {
      setError('Email is required')
      return false
    }

    if (!email.includes('@')) {
      setError('A valid email address is required')
      return false
    }

    const amountValue = parseFloat(amount)
    if (!amount || isNaN(amountValue) || amountValue <= 0) {
      setError('Valid amount is required')
      return false
    }

    if (sku) {
      const minAmount = sku.min.faceValue || 0
      const maxAmount = sku.max.faceValue || 0

      if (amountValue < minAmount) {
        setError(`Minimum amount is $${minAmount.toFixed(2)}`)
        return false
      }
      if (maxAmount > 0 && amountValue > maxAmount) {
        setError(`Maximum amount is $${maxAmount.toFixed(2)}`)
        return false
      }
    }

    setError('')
    return true
  }

  const handleSend = async () => {
    if (!validateForm() || !product || !sku) return

    setSending(true)
    setError('')

    try {
      const res = await fetch('/api/topups/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skuId: sku.skuId,
          amount: parseFloat(amount),
          mobile: mobile,
          productId: product.productId,
          productName: product.productName,
          email,
          countryCode: product.countryCode,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        setSuccess(true)
        setTimeout(() => {
          onClose()
          window.location.reload() // Refresh to update wallet balance
        }, 2000)
      } else {
        // Check if it's a PPN config error
        const errorMessage = data.error || 'Failed to send topup'
        if (errorMessage.includes('cannot process') || errorMessage.includes('try again later')) {
          setError('We cannot process this at the moment, please try again later.')
        } else {
          setError(errorMessage)
        }
      }
    } catch (err) {
      console.error('Send error:', err)
      setError('We cannot process this at the moment, please try again later.')
    } finally {
      setSending(false)
    }
  }

  if (!isOpen || !product) return null

  // Helper to get placeholder for phone input
  const getPhonePlaceholder = () => {
    if (!sku || !sku.localPhoneNumberLength || !sku.internationalCountryCode || sku.internationalCountryCode.length === 0) {
      return 'e.g., 447123456789'
    }

    const localLength = sku.localPhoneNumberLength
    const example = `${sku.internationalCountryCode[0]}${'X'.repeat(localLength)}`
    return example
  }

  // Helper to describe expected phone format from SKU metadata
  const getPhoneFormatDescription = () => {
    if (!sku || !sku.localPhoneNumberLength || !sku.internationalCountryCode || sku.internationalCountryCode.length === 0) {
      return 'Enter in international format without + prefix'
    }

    const localLength = sku.localPhoneNumberLength
    const example = `${sku.internationalCountryCode[0]}${'X'.repeat(localLength)}`
    const prefixesText = sku.internationalCountryCode.length > 1 
      ? sku.internationalCountryCode.join(', ') 
      : sku.internationalCountryCode[0]

    return `Format: ${prefixesText} + ${localLength} digits. Example: ${example}`
  }

  const phonePlaceholder = getPhonePlaceholder()
  const phoneFormatDescription = getPhoneFormatDescription()

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Send Mobile Topup
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {product.productName} - {product.operatorName}
              {product.countryCode ? ` (${product.countryCode})` : ''}
            </p>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading...</p>
            </div>
          ) : success ? (
            <div className="text-center py-8">
              <div className="text-green-600 text-5xl mb-4">✓</div>
              <p className="text-lg font-medium text-gray-900">Topup Sent Successfully!</p>
              <p className="text-sm text-gray-600 mt-2">Redirecting...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Amount Range Info */}
              {sku && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                  <p className="text-sm text-indigo-900">
                    <strong>Amount Range:</strong> ${sku.min.faceValue.toFixed(2)}
                    {sku.max.faceValue > 0 && ` - $${sku.max.faceValue.toFixed(2)}`}
                  </p>
                </div>
              )}

              {/* Mobile Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder={phonePlaceholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {phoneFormatDescription || 'Enter in international format without + prefix'}
                </p>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (USD) *
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={sku?.min.faceValue || 0}
                  max={sku?.max.faceValue || undefined}
                  step="0.01"
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={onClose}
                  disabled={sending}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending || !sku}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  {sending ? 'Sending...' : 'Send Topup'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


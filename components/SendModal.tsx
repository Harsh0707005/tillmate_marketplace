"use client"

import React, { useState, useEffect } from 'react'
import { GiftCard } from '../lib/types/giftcard'

export default function SendModal({
  card,
  isOpen,
  onClose,
}: {
  card: GiftCard | null
  isOpen: boolean
  onClose: () => void
}) {
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [amount, setAmount] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (card && isOpen) {
      // Reset form
      setRecipientName('')
      setRecipientEmail('')
      setError('')
      setSuccess(false)
      
      // Set amount for fixed-price cards
      const isFixed = card.min.faceValue === card.max.faceValue
      if (isFixed) {
        setAmount(card.min.faceValue.toString())
      } else {
        setAmount('')
      }
    }
  }, [card, isOpen])

  if (!isOpen || !card) return null

  const minAmount = card.min.faceValue
  const maxAmount = card.max.faceValue
  const isFixed = minAmount === maxAmount
  const amountValue = parseFloat(amount) || 0

/*************  ✨ Windsurf Command 🌟  *************/
  const validateForm = () => {
    if (!recipientName.trim()) {
      setError('Recipient name is required')
      return false
    }
    if (!recipientEmail.trim() || !recipientEmail.includes('@')) {
      setError('Valid recipient email is required')
      return false
    }
    if (amountValue <= 0) {
      setError('Amount is required')
      return false
    }
    if (!card.allowDecimal && !Number.isInteger(amountValue)) {
      setError('Decimal values are not allowed')
      return false
    }
    if (amountValue < minAmount) {
      setError(`Minimum amount is $${minAmount.toFixed(2)}`)
      return false
    }
    if (amountValue > maxAmount) {
      setError(`Maximum amount is $${maxAmount.toFixed(2)}`)
      return false
    }
    setError('')
    return true
  }
/*******  7d530be4-faeb-4c3f-b325-30195f017ded  *******/

  const handleSend = async () => {
    if (!validateForm()) return

    setSending(true)
    setError('')

    try {
      const res = await fetch('/api/giftcards/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skuId: card.skuId,
          skuName: card.skuName,
          amount: amountValue,
          recipientName,
          recipientEmail,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        setSuccess(true)
        // Trigger wallet balance refresh in header
        window.dispatchEvent(new CustomEvent('refreshWalletBalance'))
        setTimeout(() => {
          onClose()
        }, 2000)
      } else {
        // Check if it's a PPN config error
        const errorMessage = data.error || 'Failed to send gift card'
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
        </div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">
          &#8203;
        </span>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="sm:flex sm:items-start">
              <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                  Send {card.skuName} Gift Card
                </h3>

                {success ? (
                  <div className="text-green-600 mb-4 text-center">
                    <svg
                      className="h-12 w-12 text-green-600 mx-auto mb-2"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 10-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="font-semibold">Gift card sent successfully!</p>
                    <p className="text-sm text-gray-600">
                      The recipient will receive it shortly.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Recipient Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recipient Name *
                      </label>
                      <input
                        type="text"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Recipient Email */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recipient Email *
                      </label>
                      <input
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="john@example.com"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Amount */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Amount (${minAmount.toFixed(2)} - ${maxAmount.toFixed(2)})
                      </label>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => !isFixed && setAmount(e.target.value)}
                        min={minAmount}
                        max={maxAmount}
                        step={card.allowDecimal ? '0.01' : '1'}
                        readOnly={isFixed}
                        className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isFixed ? 'bg-gray-100 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>

                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                        {error}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex justify-end space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={onClose}
                        disabled={sending}
                        className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={sending}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {sending ? 'Sending...' : 'Send Now'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

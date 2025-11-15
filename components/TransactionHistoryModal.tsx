"use client"

import { useState, useEffect } from 'react'

interface Transaction {
  id: number
  type: string
  direction: string
  status: string
  amount: number
  productName?: string
  productCategory?: string
  recipientEmail?: string
  recipientPhone?: string
  recipientName?: string
  countryCode?: string
  externalTransactionId?: string
  correlationId?: string
  notes?: string
  metadata?: any
  createdAt: string
  updatedAt: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function TransactionHistoryModal({ isOpen, onClose }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      fetchTransactions()
    }
  }, [isOpen])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await fetch('/api/transactions')
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.transactions || [])
      } else {
        setError('Failed to load transactions')
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err)
      setError('Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'WALLET_TOPUP':
        return 'Wallet Top-Up'
      case 'GIFT_CARD':
        return 'Gift Card'
      case 'MOBILE_TOPUP':
        return 'Mobile Topup'
      default:
        return type
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = 'px-2 py-1 rounded-full text-xs font-semibold'
    switch (status) {
      case 'SUCCESS':
        return `${baseClasses} bg-green-100 text-green-800`
      case 'PENDING':
        return `${baseClasses} bg-yellow-100 text-yellow-800`
      case 'FAILED':
        return `${baseClasses} bg-red-100 text-red-800`
      case 'REFUNDED':
        return `${baseClasses} bg-blue-100 text-blue-800`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatAmount = (amount: number, direction: string) => {
    const sign = direction === 'CREDIT' ? '+' : '-'
    const color = direction === 'CREDIT' ? 'text-green-600' : 'text-red-600'
    return (
      <span className={`font-semibold ${color}`}>
        {sign}${amount.toFixed(2)}
      </span>
    )
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold">Transaction History</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : error ? (
            <div className="text-center py-12 text-red-600">{error}</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No transactions found
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-lg">
                          {getTypeLabel(tx.type)}
                        </span>
                        <span className={getStatusBadge(tx.status)}>
                          {tx.status}
                        </span>
                      </div>
                      {tx.productName && (
                        <p className="text-sm text-gray-600 mb-1">
                          {tx.productName}
                          {tx.countryCode && ` (${tx.countryCode})`}
                        </p>
                      )}
                      {tx.recipientEmail && (
                        <p className="text-xs text-gray-500">
                          To: {tx.recipientEmail}
                          {tx.recipientName && ` (${tx.recipientName})`}
                        </p>
                      )}
                      {tx.recipientPhone && (
                        <p className="text-xs text-gray-500">
                          Phone: {tx.recipientPhone}
                        </p>
                      )}
                      {tx.notes && (
                        <p className="text-xs text-red-600 mt-1">{tx.notes}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-lg mb-1">
                        {formatAmount(tx.amount, tx.direction)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatDate(tx.createdAt)}
                      </div>
                      {tx.externalTransactionId && (
                        <div className="text-xs text-gray-400 mt-1">
                          ID: {tx.externalTransactionId}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}


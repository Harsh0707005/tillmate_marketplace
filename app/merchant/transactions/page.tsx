"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'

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

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTransactions()
  }, [])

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
      case 'ORDER':
        return 'Order'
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-gray-900">Transaction History</h1>
            <Link
              href="/merchant/wallet"
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              ← Back to Wallet
            </Link>
          </div>
          <p className="text-gray-600">
            View all your transactions including wallet top-ups, gift cards, and mobile topups
          </p>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : error ? (
            <div className="text-center py-12 text-red-600">{error}</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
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
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <p className="text-lg font-medium">No transactions found</p>
              <p className="text-sm mt-2">Your transaction history will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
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
                    <div className="text-right ml-4">
                      <div className="text-xl mb-1">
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
      </div>
    </div>
  )
}


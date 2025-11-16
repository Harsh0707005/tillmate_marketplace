"use client"

import { useEffect, useState, useCallback, useMemo } from 'react'
import CustomSelect from '@/components/CustomSelect'
import DashboardSkeleton from '@/components/DashboardSkeleton'

interface Transaction {
  id: number
  merchantId: number
  type: string
  direction: string
  status: string
  amount: number
  productId: number | null
  productName: string | null
  productCategory: string | null
  countryCode: string | null
  recipientEmail: string | null
  recipientPhone: string | null
  recipientName: string | null
  correlationId: string | null
  externalTransactionId: string | null
  createdAt: string
  merchant: {
    id: number
    name: string
    email: string
  }
}

interface Merchant {
  id: number
  name: string
  email: string
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [filters, setFilters] = useState({
    merchantId: 'all',
    status: 'all',
    type: 'all',
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  })

  useEffect(() => {
    fetchMerchants()
  }, [])

  useEffect(() => {
    fetchTransactions()
  }, [filters, pagination.page])

  const fetchMerchants = async () => {
    try {
      const res = await fetch('/api/superadmin/merchants')
      if (res.ok) {
        const data = await res.json()
        setMerchants(data.merchants || [])
      }
    } catch (error) {
      console.error('Failed to fetch merchants:', error)
    }
  }

  const fetchTransactions = useCallback(async () => {
    setIsTransitioning(true)
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
        ...(filters.merchantId !== 'all' && { merchantId: filters.merchantId }),
        ...(filters.status !== 'all' && { status: filters.status }),
        ...(filters.type !== 'all' && { type: filters.type }),
      })

      const res = await fetch(`/api/superadmin/transactions?${params}`)
      if (res.ok) {
        const data = await res.json()
        await new Promise(resolve => setTimeout(resolve, 150))
        setTransactions(data.transactions || [])
        setPagination(data.pagination || pagination)
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setLoading(false)
      setIsTransitioning(false)
    }
  }, [filters, pagination.page, pagination.limit])

  const handleFilterChange = useCallback((key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPagination((prev) => ({ ...prev, page: 1 }))
  }, [])

  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }, [])

  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }, [])

  const getTypeLabel = useCallback((type: string) => {
    const typeMap: Record<string, string> = {
      WALLET_TOPUP: 'Wallet Topup',
      GIFT_CARD: 'Gift Card',
      MOBILE_TOPUP: 'Mobile Topup',
    }
    return typeMap[type] || type
  }, [])

  const getStatusColor = useCallback((status: string) => {
    const colorMap: Record<string, string> = {
      SUCCESS: 'bg-gray-100 text-gray-700',
      PENDING: 'bg-gray-100 text-gray-700',
      FAILED: 'bg-gray-100 text-gray-700',
      REFUNDED: 'bg-gray-100 text-gray-700',
    }
    return colorMap[status] || 'bg-gray-100 text-gray-700'
  }, [])

  const merchantOptions = useMemo(() => [
    { value: 'all', label: 'All Merchants' },
    ...merchants.map((m) => ({ value: String(m.id), label: `${m.name} (${m.email})` })),
  ], [merchants])

  const statusOptions = useMemo(() => [
    { value: 'all', label: 'All Statuses' },
    { value: 'SUCCESS', label: 'Success' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'FAILED', label: 'Failed' },
    { value: 'REFUNDED', label: 'Refunded' },
  ], [])

  const typeOptions = useMemo(() => [
    { value: 'all', label: 'All Types' },
    { value: 'WALLET_TOPUP', label: 'Wallet Topup' },
    { value: 'GIFT_CARD', label: 'Gift Card' },
    { value: 'MOBILE_TOPUP', label: 'Mobile Topup' },
  ], [])

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          </div>
          
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-[200px]">
              <CustomSelect
                value={filters.merchantId}
                onChange={(value) => handleFilterChange('merchantId', value)}
                options={merchantOptions}
                placeholder="All Merchants"
              />
            </div>
            <div className="min-w-[160px]">
              <CustomSelect
                value={filters.status}
                onChange={(value) => handleFilterChange('status', value)}
                options={statusOptions}
                placeholder="All Statuses"
              />
            </div>
            <div className="min-w-[160px]">
              <CustomSelect
                value={filters.type}
                onChange={(value) => handleFilterChange('type', value)}
                options={typeOptions}
                placeholder="All Types"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading && transactions.length === 0 ? (
          <DashboardSkeleton />
        ) : (
          <div className={`transition-opacity duration-300 ${isTransitioning ? 'opacity-50' : 'opacity-100'}`}>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              {transactions.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">ID</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Merchant</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Direction</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Details</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {transactions.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-gray-50 transition-colors">
                            <td className="py-2.5 px-3 text-sm text-gray-900 font-medium">#{transaction.id}</td>
                            <td className="py-2.5 px-3">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{transaction.merchant.name}</p>
                                <p className="text-xs text-gray-500">{transaction.merchant.email}</p>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-sm text-gray-700">{getTypeLabel(transaction.type)}</td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                                transaction.direction === 'CREDIT' 
                                  ? 'bg-green-50 text-green-700' 
                                  : 'bg-red-50 text-red-700'
                              }`}>
                                {transaction.direction}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-sm font-semibold text-gray-900">
                              {transaction.direction === 'CREDIT' ? '+' : '-'}{formatCurrency(transaction.amount)}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${getStatusColor(transaction.status)}`}>
                                {transaction.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-sm text-gray-600">
                              <div className="max-w-xs">
                                {transaction.productName && (
                                  <p className="truncate">{transaction.productName}</p>
                                )}
                                {transaction.recipientEmail && (
                                  <p className="text-xs text-gray-500 truncate">To: {transaction.recipientEmail}</p>
                                )}
                                {transaction.recipientPhone && (
                                  <p className="text-xs text-gray-500 truncate">To: {transaction.recipientPhone}</p>
                                )}
                                {transaction.externalTransactionId && (
                                  <p className="text-xs text-gray-500 truncate">Ext: {transaction.externalTransactionId}</p>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-sm text-gray-500">{formatDate(transaction.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Pagination */}
                  {pagination.totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                      <div className="text-sm text-gray-700">
                        Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                        {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} transactions
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                          disabled={pagination.page === 1}
                          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <span className="text-sm text-gray-700">
                          Page {pagination.page} of {pagination.totalPages}
                        </span>
                        <button
                          onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                          disabled={pagination.page >= pagination.totalPages}
                          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">No transactions found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


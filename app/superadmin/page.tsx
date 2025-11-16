"use client"

import { useEffect, useState, useMemo, useCallback, memo } from 'react'
import CustomSelect from '@/components/CustomSelect'
import DashboardSkeleton from '@/components/DashboardSkeleton'

interface DashboardStats {
  timeframe: string
  stats: {
    totalMerchants: number
    giftCardAmount: number
    giftCardCount: number
    topupAmount: number
    topupCount: number
    physicalItemsAmount: number
    physicalItemsCount: number
    totalRevenue: number
  }
  topMerchants: Array<{
    name: string
    email: string
    totalAmount: number
    transactionCount: number
    orderCount: number
  }>
  recentOrders: Array<{
    id: number
    totalPrice: number
    quantity: number
    status: string
    createdAt: string
    merchant: {
      name: string
      email: string
    }
    product: {
      name: string
      image: string
    }
  }>
  recentTransactions: Array<{
    id: number
    type: string
    amount: number
    status: string
    createdAt: string
    productName: string | null
    merchant: {
      name: string
      email: string
    }
  }>
}

export default function SuperAdminDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardStats | null>(null)
  const [timeframe, setTimeframe] = useState('7d')
  const [loadingStats, setLoadingStats] = useState(true)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const fetchDashboardStats = useCallback(async () => {
    setIsTransitioning(true)
    // Keep previous data visible during transition
    try {
      const res = await fetch(`/api/superadmin/dashboard/stats?timeframe=${timeframe}`)
      if (res.ok) {
        const data = await res.json()
        // Small delay for smooth transition
        await new Promise(resolve => setTimeout(resolve, 150))
        setDashboardData(data)
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
    } finally {
      setLoadingStats(false)
      setIsTransitioning(false)
    }
  }, [timeframe])

  useEffect(() => {
    fetchDashboardStats()
  }, [fetchDashboardStats])

  const handleTimeframeChange = useCallback((value: string) => {
    setTimeframe(value)
    setLoadingStats(true)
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

  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }, [])

  const timeframeOptions = useMemo(() => [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'all', label: 'All time' },
  ], [])

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <div className="flex items-center gap-2">
                <CustomSelect
                  value={timeframe}
                  onChange={handleTimeframeChange}
                  options={timeframeOptions}
                />
              </div>
            </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
          {loadingStats && !dashboardData ? (
            <DashboardSkeleton />
          ) : dashboardData ? (
            <div className={`transition-opacity duration-300 ${isTransitioning ? 'opacity-50' : 'opacity-100'}`}>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Total Merchants */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">Total Merchants</p>
                      <p className="text-2xl font-semibold text-gray-900">{dashboardData.stats.totalMerchants}</p>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>

                {/* Gift Cards */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">Gift Cards Sent</p>
                      <p className="text-2xl font-semibold text-gray-900">{formatCurrency(dashboardData.stats.giftCardAmount)}</p>
                      <p className="text-xs text-gray-500 mt-1">{dashboardData.stats.giftCardCount} transactions</p>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                </div>

                {/* Mobile Topups */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">Mobile Topups</p>
                      <p className="text-2xl font-semibold text-gray-900">{formatCurrency(dashboardData.stats.topupAmount)}</p>
                      <p className="text-xs text-gray-500 mt-1">{dashboardData.stats.topupCount} transactions</p>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>

                {/* Physical Items */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-1">Physical Items</p>
                      <p className="text-2xl font-semibold text-gray-900">{formatCurrency(dashboardData.stats.physicalItemsAmount)}</p>
                      <p className="text-xs text-gray-500 mt-1">{dashboardData.stats.physicalItemsCount} items sold</p>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Total Revenue Card */}
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                    <p className="text-3xl font-semibold text-gray-900">{formatCurrency(dashboardData.stats.totalRevenue)}</p>
                    <p className="text-xs text-gray-500 mt-1">Across all channels</p>
                  </div>
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Top Merchants */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <h2 className="text-base font-semibold text-gray-900 mb-4">Top Merchants</h2>
                  {dashboardData.topMerchants.length > 0 ? (
                    <div className="space-y-2">
                      {dashboardData.topMerchants.map((merchant, index) => (
                        <div key={merchant.email} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center">
                              <span className="text-xs font-medium text-gray-600">{index + 1}</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{merchant.name}</p>
                              <p className="text-xs text-gray-500">{merchant.email}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(merchant.totalAmount)}</p>
                            <p className="text-xs text-gray-500">
                              {merchant.transactionCount + merchant.orderCount} {merchant.transactionCount + merchant.orderCount === 1 ? 'txn' : 'txns'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-8">No merchant data available</p>
                  )}
                </div>

                {/* Recent Transactions */}
                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <h2 className="text-base font-semibold text-gray-900 mb-4">Recent Transactions</h2>
                  {dashboardData.recentTransactions.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {dashboardData.recentTransactions.map((transaction) => (
                        <div key={transaction.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center">
                              {transaction.type === 'GIFT_CARD' ? (
                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {transaction.type === 'GIFT_CARD' ? 'Gift Card' : 'Mobile Topup'}
                              </p>
                              <p className="text-xs text-gray-500">{transaction.merchant.name}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(transaction.amount)}</p>
                            <p className="text-xs text-gray-500">{formatDate(transaction.createdAt)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-8">No recent transactions</p>
                  )}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white rounded-lg border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-gray-900">Recent Orders</h2>
                  <a
                    href="/superadmin/orders"
                    className="text-sm text-gray-600 hover:text-gray-900 font-medium"
                  >
                    View all →
                  </a>
                </div>
                {dashboardData.recentOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Order ID</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Product</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Merchant</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Qty</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                          <th className="text-left py-2.5 px-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {dashboardData.recentOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                            <td className="py-2.5 px-3 text-sm text-gray-900 font-medium">#{order.id}</td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={order.product.image}
                                  alt={order.product.name}
                                  className="w-8 h-8 rounded object-cover border border-gray-200"
                                />
                                <span className="text-sm text-gray-900">{order.product.name}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-sm text-gray-700">{order.merchant.name}</td>
                            <td className="py-2.5 px-3 text-sm text-gray-700">{order.quantity}</td>
                            <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{formatCurrency(order.totalPrice)}</td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                                order.status === 'DELIVERED' ? 'bg-gray-100 text-gray-700' :
                                order.status === 'IN_TRANSIT' ? 'bg-gray-100 text-gray-700' :
                                order.status === 'PENDING' ? 'bg-gray-100 text-gray-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {order.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-sm text-gray-500">{formatDate(order.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-8">No recent orders</p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">Failed to load dashboard data</p>
            </div>
          )}
      </div>
    </div>
  )
}

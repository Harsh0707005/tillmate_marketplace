"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Header() {
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWalletBalance()
    
    // Listen for wallet balance refresh events
    const handleRefresh = () => {
      fetchWalletBalance()
    }
    window.addEventListener('refreshWalletBalance', handleRefresh)
    
    return () => {
      window.removeEventListener('refreshWalletBalance', handleRefresh)
    }
  }, [])

  const fetchWalletBalance = async () => {
    try {
      const res = await fetch('/api/merchant/me')
      if (res.ok) {
        const data = await res.json()
        setWalletBalance(data.merchant?.wallet ?? null)
      }
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <header className="w-full border-b bg-white">
      <div className="container flex items-center justify-between py-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center">
            <img 
              src="https://usetillmate.com/landlord/images/logo/tillmate.png" 
              alt="Tillmate Marketplace" 
              className="h-8 w-auto"
            />
          </Link>
          {walletBalance !== null && (
            <nav className="hidden md:flex items-center gap-4">
              <Link
                href="/merchant/wallet"
                className="text-sm font-medium text-gray-700 hover:text-indigo-600 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/digital"
                className="text-sm font-medium text-gray-700 hover:text-indigo-600 transition-colors"
              >
                Digital
              </Link>
              <Link
                href="/physical"
                className="text-sm font-medium text-gray-700 hover:text-indigo-600 transition-colors"
              >
                Physical Items
              </Link>
            </nav>
          )}
        </div>
        <nav className="flex items-center gap-4">
          {loading ? (
            <div className="h-5 w-20 bg-gray-200 rounded animate-pulse"></div>
          ) : walletBalance !== null ? (
            <>
              <Link
                href="/merchant/wallet"
                className="flex items-center space-x-2 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <svg
                  className="h-5 w-5 text-indigo-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="text-sm font-semibold text-indigo-900">
                  ${walletBalance.toFixed(2)}
                </span>
              </Link>
              <Link
                href="/merchant/transactions"
                className="flex items-center space-x-2 bg-white px-4 py-2 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
              >
                <svg
                  className="h-5 w-5 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                  />
                </svg>
                <span>Transaction History</span>
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  )
}

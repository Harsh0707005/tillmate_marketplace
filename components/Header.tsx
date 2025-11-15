"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'

export default function Header() {
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWalletBalance()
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
        <Link href="/" className="text-xl font-semibold">Tillmate Marketplace</Link>
        <nav className="flex items-center">
          {loading ? (
            <div className="h-5 w-20 bg-gray-200 rounded animate-pulse"></div>
          ) : walletBalance !== null ? (
            <div className="flex items-center space-x-2 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-200">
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
            </div>
          ) : null}
        </nav>
      </div>
    </header>
  )
}

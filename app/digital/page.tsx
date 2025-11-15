"use client"

import { useEffect, useState, useRef } from 'react'
import { GiftCard } from '../../lib/types/giftcard'
import GiftCardCard from '../../components/GiftCardCard'
import SearchBar from '../../components/SearchBar'
import SendModal from '../../components/SendModal'
import Header from '../../components/Header'

export default function DigitalPage() {
  const [giftCards, setGiftCards] = useState<GiftCard[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<GiftCard | null>(null)
  const [isPageEnabled, setIsPageEnabled] = useState(true)
  const debounceRef = useRef<number | null>(null)

  const perPage = 20

  // Check if digital page is enabled
  useEffect(() => {
    async function checkPageStatus() {
      try {
        const res = await fetch('/api/settings/digital-page')
        if (res.ok) {
          const data = await res.json()
          setIsPageEnabled(data.enabled)
        }
      } catch (error) {
        console.error('Error checking page status:', error)
      } finally {
        setLoading(false)
      }
    }
    
    checkPageStatus()
  }, [])

  useEffect(() => {
    if (!isPageEnabled) {
      setLoading(false)
      return
    }
    // initial load
    fetchPage(1, '')
  }, [isPageEnabled])

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      setPage(1)
      fetchPage(1, query)
    }, 500)
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [query])

  async function fetchPage(p: number, q: string) {
    try {
      if (p === 1) setLoading(true)
      else setLoadingMore(true)

      const url = q
        ? `/api/giftcards/search?q=${encodeURIComponent(q)}&page=${p}&limit=${perPage}`
        : `/api/giftcards?page=${p}&limit=${perPage}`

      const res = await fetch(url)
      if (!res.ok) throw new Error('API error')
      const data = await res.json()

      if (p === 1) setGiftCards(data.payLoad || [])
      else setGiftCards((prev) => [...prev, ...(data.payLoad || [])])

      setHasNext(!!data.pagination?.hasNextPage)
      setPage(p)
    } catch (err) {
      console.error(err)
      // toast fallback could be added
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  const loadMore = () => {
    fetchPage(page + 1, query)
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

  if (!isPageEnabled) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto p-4">
          <div className="text-center py-10">
            <h2 className="text-2xl font-bold mb-2">Page Unavailable</h2>
            <p className="text-gray-600">This page is currently disabled by the administrator.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-4">Digital Gift Cards</h1>
        
        <SearchBar value={query} onChange={setQuery} placeholder="Search gift cards..." />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-md p-4 animate-pulse h-48"></div>
            ))}
          </div>
        ) : (
          <>
            {giftCards.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
                {giftCards.map((card) => (
                  <GiftCardCard
                    key={card.skuId}
                    card={card}
                    onBuy={() => setSelected(card)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-gray-500">No gift cards found.</p>
              </div>
            )}

            {hasNext && (
              <div className="mt-8 text-center">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {loadingMore ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <SendModal
          isOpen={!!selected}
          onClose={() => setSelected(null)}
          card={selected}
        />
      )}
    </div>
  )
}

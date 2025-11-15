"use client"

import { useEffect, useState, useRef, useCallback } from 'react'
import { GiftCard } from '../../lib/types/giftcard'
import GiftCardCard from '../../components/GiftCardCard'
import GiftCardSkeleton from '../../components/GiftCardSkeleton'
import SearchBar from '../../components/SearchBar'
import SendModal from '../../components/SendModal'
import Header from '../../components/Header'
import TopupsTab from '../../components/TopupsTab'

type TabType = 'gift-cards' | 'topups'

export default function DigitalPage() {
  const [activeTab, setActiveTab] = useState<TabType>('gift-cards')
  const [giftCards, setGiftCards] = useState<GiftCard[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [searchLoading, setSearchLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<GiftCard | null>(null)
  const [isPageEnabled, setIsPageEnabled] = useState(true)
  const debounceRef = useRef<number | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const observerTarget = useRef<HTMLDivElement | null>(null)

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
        setInitialLoading(false)
      }
    }
    
    checkPageStatus()
  }, [])

  const fetchPage = useCallback(async (p: number, q: string, isSearch: boolean = false) => {
    // Cancel any previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new AbortController for this request
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    try {
      // Set appropriate loading state
      if (p === 1) {
        if (isSearch) {
          setSearchLoading(true)
        } else {
          setInitialLoading(true)
        }
      } else {
        setLoadingMore(true)
      }

      const url = q
        ? `/api/giftcards/search?q=${encodeURIComponent(q)}&page=${p}&limit=${perPage}`
        : `/api/giftcards?page=${p}&limit=${perPage}`

      const res = await fetch(url, { signal: abortController.signal })
      
      if (!res.ok) throw new Error('API error')
      const data = await res.json()

      if (p === 1) {
        setGiftCards(data.payLoad || [])
      } else {
        setGiftCards((prev) => [...prev, ...(data.payLoad || [])])
      }

      setHasNext(!!data.pagination?.hasNextPage)
      setPage(p)
    } catch (err: any) {
      console.error('Fetch error:', err)
    } finally {
      if (p === 1) {
        setInitialLoading(false)
        setSearchLoading(false)
      } else {
        setLoadingMore(false)
      }
    }
  }, [perPage])

  // Initial load - only runs once when page is enabled
  useEffect(() => {
    if (!isPageEnabled || initialLoading) return
    
    // Initial load without search
    fetchPage(1, '', false)
  }, [isPageEnabled, initialLoading, fetchPage])

  // Search effect - debounced, only updates results area
  useEffect(() => {
    // Skip initial render when query is empty and we haven't loaded yet
    if (initialLoading) return

    // Cancel any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Clear existing debounce
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current)
    }

    // Debounce search
    debounceRef.current = window.setTimeout(() => {
      setPage(1)
      fetchPage(1, query, true)
    }, 300) // Reduced debounce time for better UX

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [query, initialLoading, fetchPage])

  const loadMore = useCallback(() => {
    if (!loadingMore && hasNext && !searchLoading) {
      fetchPage(page + 1, query, false)
    }
  }, [page, query, fetchPage, loadingMore, hasNext, searchLoading])

  // Infinite scroll observer
  useEffect(() => {
    if (activeTab !== 'gift-cards') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNext && !loadingMore && !searchLoading && !initialLoading) {
          loadMore()
        }
      },
      {
        root: null,
        rootMargin: '100px', // Start loading 100px before reaching the bottom
        threshold: 0.1,
      }
    )

    const currentTarget = observerTarget.current
    if (currentTarget) {
      observer.observe(currentTarget)
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget)
      }
    }
  }, [hasNext, loadingMore, searchLoading, initialLoading, loadMore, activeTab])

  // Initial loading state - show skeleton loaders
  if (initialLoading && giftCards.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto p-4">
          <h1 className="text-3xl font-bold mb-6">Digital Products</h1>
          
          {/* Tab Switcher */}
          <div className="mb-6 border-b border-gray-200">
            <nav className="flex" aria-label="Tabs">
              <button
                className="flex-1 py-4 px-1 border-b-2 border-indigo-500 text-indigo-600 font-medium text-sm text-center"
              >
                Gift Cards
              </button>
              <button
                className="flex-1 py-4 px-1 border-b-2 border-transparent text-gray-500 font-medium text-sm text-center"
              >
                Mobile Topups
              </button>
            </nav>
          </div>

          <div className="mb-6">
            <SearchBar value="" onChange={() => {}} placeholder="Search gift cards..." />
          </div>

          {/* Skeleton grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
            {[...Array(8)].map((_, i) => (
              <GiftCardSkeleton key={i} />
            ))}
          </div>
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
        <h1 className="text-3xl font-bold mb-6">Digital Products</h1>
        
        {/* Tab Switcher */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('gift-cards')}
              className={`flex-1 py-4 px-1 border-b-2 font-medium text-sm transition-colors text-center ${
                activeTab === 'gift-cards'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Gift Cards
            </button>
            <button
              onClick={() => setActiveTab('topups')}
              className={`flex-1 py-4 px-1 border-b-2 font-medium text-sm transition-colors text-center ${
                activeTab === 'topups'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Mobile Topups
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'gift-cards' ? (
          <>
            <div className="mb-6">
              <SearchBar value={query} onChange={setQuery} placeholder="Search gift cards..." />
            </div>

            {/* Results area - smoothly transitions without page reload */}
            <div className="mt-6 transition-opacity duration-200" style={{ opacity: searchLoading ? 0.5 : 1 }}>
              {searchLoading && giftCards.length === 0 ? (
                // Show skeletons when searching and no results yet
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {[...Array(8)].map((_, i) => (
                    <GiftCardSkeleton key={i} />
                  ))}
                </div>
              ) : giftCards.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {giftCards.map((card) => (
                      <GiftCardCard
                        key={card.skuId}
                        card={card}
                        onBuy={() => setSelected(card)}
                      />
                    ))}
                  </div>

                  {/* Infinite scroll sentinel */}
                  {hasNext && !searchLoading && (
                    <div ref={observerTarget} className="mt-8 py-4">
                      {loadingMore && (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                          <span className="ml-3 text-gray-600">Loading more...</span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : !searchLoading && !initialLoading ? (
                <div className="text-center py-10">
                  <p className="text-gray-500">No gift cards found.</p>
                </div>
              ) : null}
            </div>
          </>
        ) : (
          <TopupsTab />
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

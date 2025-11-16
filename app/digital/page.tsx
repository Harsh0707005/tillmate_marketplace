"use client"

import { useEffect, useState, useRef, useCallback } from 'react'
import { GiftCard } from '../../lib/types/giftcard'
import GiftCardCard from '../../components/GiftCardCard'
import GiftCardSkeleton from '../../components/GiftCardSkeleton'
import SearchBar from '../../components/SearchBar'
import SendModal from '../../components/SendModal'
import Header from '../../components/Header'
import TopupsTab from '../../components/TopupsTab'
import CountryDropdown from '../../components/CountryDropdown'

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
  const [country, setCountry] = useState<string>('')
  const [countries, setCountries] = useState<{ countryCode: string; countryName: string }[]>([])
  const [countriesLoading, setCountriesLoading] = useState(false)
  const [selected, setSelected] = useState<GiftCard | null>(null)
  const [isPageEnabled, setIsPageEnabled] = useState(true)
  const [giftCardsEnabled, setGiftCardsEnabled] = useState(true)
  const [topupsEnabled, setTopupsEnabled] = useState(true)
  const [visibilityLoading, setVisibilityLoading] = useState(true)
  const debounceRef = useRef<number | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const observerTarget = useRef<HTMLDivElement | null>(null)

  const perPage = 20

  // Load available countries
  useEffect(() => {
    async function fetchCountries() {
      try {
        setCountriesLoading(true)
        const res = await fetch('/api/countries')
        const data = await res.json()
        if (res.ok && data.payLoad) {
          // Sort countries alphabetically by country name
          const sorted = [...data.payLoad].sort((a, b) => {
            const nameA = (a.countryName || a.countryCode).toLowerCase()
            const nameB = (b.countryName || b.countryCode).toLowerCase()
            return nameA.localeCompare(nameB)
          })
          setCountries(sorted)
        } else {
          console.error('Failed to load countries', data)
        }
      } catch (error) {
        console.error('Failed to load countries:', error)
      } finally {
        setCountriesLoading(false)
      }
    }

    fetchCountries()
  }, [])

  // Check if digital page and sub-features are enabled
  useEffect(() => {
    async function checkPageStatus() {
      try {
        const [digitalRes, giftCardsRes, topupsRes] = await Promise.all([
          fetch('/api/visibility/digital_items_enabled'),
          fetch('/api/visibility/gift_cards_enabled'),
          fetch('/api/visibility/topups_enabled'),
        ])
        
        if (digitalRes.ok) {
          const data = await digitalRes.json()
          setIsPageEnabled(data.enabled)
        }
        
        let giftCards = true
        let topups = true
        
        if (giftCardsRes.ok) {
          const data = await giftCardsRes.json()
          giftCards = data.enabled
          setGiftCardsEnabled(giftCards)
        }
        
        if (topupsRes.ok) {
          const data = await topupsRes.json()
          topups = data.enabled
          setTopupsEnabled(topups)
        }
        
        // Set active tab to first available option
        if (!giftCards && topups) {
          setActiveTab('topups')
        } else if (giftCards && !topups) {
          setActiveTab('gift-cards')
        } else if (giftCards) {
          setActiveTab('gift-cards')
        }
      } catch (error) {
        console.error('Error checking page status:', error)
      } finally {
        setInitialLoading(false)
        setVisibilityLoading(false)
      }
    }
    
    checkPageStatus()
  }, [])

  const fetchPage = useCallback(async (p: number, q: string, countryCode: string, isSearch: boolean = false) => {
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

      const params = new URLSearchParams({
        page: String(p),
        limit: String(perPage),
      })

      if (q) params.set('q', q)
      if (countryCode) params.set('countryCode', countryCode)

      const url = q
        ? `/api/giftcards/search?${params.toString()}`
        : `/api/giftcards?${params.toString()}`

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
    if (visibilityLoading || !isPageEnabled || initialLoading) return
    
    // Only load gift cards if they're enabled
    if (giftCardsEnabled && activeTab === 'gift-cards') {
    fetchPage(1, '', '', false)
    }
  }, [visibilityLoading, isPageEnabled, initialLoading, fetchPage, giftCardsEnabled, activeTab])

  // Search effect - debounced, only updates results area
  useEffect(() => {
    // Skip until visibility is resolved and gift cards tab is active
    if (
      visibilityLoading ||
      initialLoading ||
      !giftCardsEnabled ||
      activeTab !== 'gift-cards'
    ) {
      return
    }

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
      fetchPage(1, query, country, true)
    }, 300) // Reduced debounce time for better UX

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [query, country, initialLoading, fetchPage, visibilityLoading, giftCardsEnabled, activeTab])

  const loadMore = useCallback(() => {
    if (!loadingMore && hasNext && !searchLoading) {
      fetchPage(page + 1, query, country, false)
  }
  }, [page, query, country, fetchPage, loadingMore, hasNext, searchLoading])

  // Infinite scroll observer
  useEffect(() => {
    if (visibilityLoading || activeTab !== 'gift-cards' || !giftCardsEnabled) return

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
  }, [hasNext, loadingMore, searchLoading, initialLoading, loadMore, activeTab, visibilityLoading, giftCardsEnabled])

  if (visibilityLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto p-4">
          <div className="flex items-center justify-center py-24">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
              <p className="text-gray-600">Loading digital products...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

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

          <div className="mb-6 flex flex-col md:flex-row md:items-center md:space-x-4 gap-3">
            <div className="flex-1">
              <SearchBar value="" onChange={() => {}} placeholder="Search gift cards..." />
            </div>
            <div className="w-full md:w-64">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 002 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div className="w-full pl-12 pr-10 py-3 bg-gray-200 rounded-full animate-pulse"></div>
              </div>
            </div>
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
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="bg-white rounded-lg shadow-md p-8">
              <svg
                className="mx-auto h-16 w-16 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                Digital Products Temporarily Unavailable
              </h1>
              <p className="text-lg text-gray-600 mb-6">
                We're currently updating our digital products. Please check back later.
              </p>
              <p className="text-sm text-gray-500">
                Thank you for your patience!
              </p>
            </div>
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
        {(giftCardsEnabled || topupsEnabled) && (
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex" aria-label="Tabs">
              {giftCardsEnabled && (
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
              )}
              {topupsEnabled && (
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
              )}
          </nav>
        </div>
        )}

        {/* Tab Content */}
        {!giftCardsEnabled && !topupsEnabled ? (
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="bg-white rounded-lg shadow-md p-8">
              <svg
                className="mx-auto h-16 w-16 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Digital Products Temporarily Unavailable
              </h2>
              <p className="text-lg text-gray-600 mb-6">
                We're currently updating our digital products. Please check back later.
              </p>
              <p className="text-sm text-gray-500">
                Thank you for your patience!
              </p>
            </div>
          </div>
        ) : activeTab === 'gift-cards' && giftCardsEnabled ? (
          <>
            <div className="mb-6 flex flex-col md:flex-row md:items-center md:space-x-4 gap-3">
              <div className="flex-1">
        <SearchBar value={query} onChange={setQuery} placeholder="Search gift cards..." />
              </div>
              <CountryDropdown
                countries={countries}
                selectedCountry={country}
                onSelect={setCountry}
                loading={countriesLoading}
              />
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
        ) : activeTab === 'topups' && topupsEnabled ? (
          <TopupsTab />
        ) : (
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="bg-white rounded-lg shadow-md p-8">
              <svg
                className="mx-auto h-16 w-16 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                {activeTab === 'gift-cards' ? 'Gift Cards' : 'Mobile Topups'} Temporarily Unavailable
              </h2>
              <p className="text-lg text-gray-600 mb-6">
                We're currently updating this feature. Please check back later.
              </p>
              <p className="text-sm text-gray-500">
                Thank you for your patience!
              </p>
            </div>
          </div>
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

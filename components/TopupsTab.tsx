"use client"

import { useEffect, useState } from 'react'
import TopupProductCard from './TopupProductCard'
import TopupModal from './TopupModal'
import SearchBar from './SearchBar'
import UnavailableMessage from './UnavailableMessage'
import ErrorMessage from './ErrorMessage'

interface TopupProduct {
  productId: number
  productName: string
  countryCode: string
  operatorName: string
}

export default function TopupsTab() {
  const [products, setProducts] = useState<TopupProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<TopupProduct | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/topups/products')
      const data = await res.json()

      if (res.ok && data.payLoad && Array.isArray(data.payLoad)) {
        setProducts(data.payLoad)
      } else {
        // Check if it's a PPN config error (503 status or specific message)
        const errorMessage = data.responseMessage || data.error || 'Failed to load topup products'
        if (res.status === 503 || errorMessage.includes('cannot display') || errorMessage.includes('try again later')) {
          setError('We cannot display this at the moment, please try again later.')
        } else {
          setError(errorMessage)
        }
      }
    } catch (err) {
      console.error('Fetch products error:', err)
      setError('We cannot display this at the moment, please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter((product) => {
    const query = searchQuery.toLowerCase()
    return (
      product.productName.toLowerCase().includes(query) ||
      product.operatorName.toLowerCase().includes(query) ||
      product.countryCode.toLowerCase().includes(query)
    )
  })

  if (loading) {
    return (
      <div className="py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-md p-6 animate-pulse h-40"></div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    const isUnavailable = error.includes('cannot display') || error.includes('try again later')
    if (isUnavailable) {
      return (
        <UnavailableMessage
          title="Topups Temporarily Unavailable"
          message="We cannot display this at the moment, please try again later."
          icon="phone"
        />
      )
    }
    return (
      <ErrorMessage
        message={error}
        onRetry={fetchProducts}
      />
    )
  }

  return (
    <div>
      {/* Search Box */}
      <div className="mb-6">
        <SearchBar 
          value={searchQuery} 
          onChange={setSearchQuery} 
          placeholder="Search by operator, country..." 
        />
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <TopupProductCard
              key={product.productId}
              product={product}
              onSelect={() => setSelectedProduct(product)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-10">
          <p className="text-gray-500">
            {searchQuery ? 'No products found matching your search.' : 'No topup products available.'}
          </p>
        </div>
      )}

      {/* Topup Modal */}
      <TopupModal
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}


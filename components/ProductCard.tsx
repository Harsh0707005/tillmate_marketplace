"use client"

import Link from 'next/link'

interface Product {
  id: number
  name: string
  image: string
  description: string
  price?: number
  category: {
    id: number
    name: string
  }
  subcategory: {
    id: number
    name: string
  }
}

interface Props {
  product: Product
}

export default function ProductCard({ product }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col">
      <div className="relative h-48 bg-gray-200 overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            // Fallback to placeholder if image fails to load
            ;(e.target as HTMLImageElement).src =
              'https://via.placeholder.com/400x300?text=No+Image'
          }}
        />
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="mb-2">
          <span className="text-xs text-indigo-600 font-medium">
            {product.category.name} / {product.subcategory.name}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {product.name}
        </h3>
        <p className="text-xl font-bold text-indigo-600 mb-2">
          ${(product.price || 0).toFixed(2)}
        </p>
        <p className="text-sm text-gray-600 mb-4 line-clamp-3 flex-1">
          {product.description}
        </p>
        <Link
          href={`/physical/${product.id}`}
          className="mt-auto w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-center"
        >
          View Details
        </Link>
      </div>
    </div>
  )
}


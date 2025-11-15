"use client"

interface TopupProduct {
  productId: number
  productName: string
  countryCode: string
  operatorName: string
}

interface Props {
  product: TopupProduct
  onSelect: () => void
}

export default function TopupProductCard({ product, onSelect }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 cursor-pointer border border-gray-200 h-full flex flex-col"
         onClick={onSelect}>
      <div className="flex items-start justify-between mb-4 flex-1">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
            {product.productName}
          </h3>
          <p className="text-sm text-gray-600 line-clamp-1">
            {product.operatorName}
          </p>
        </div>
        <div className="ml-4 flex-shrink-0">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
            {product.countryCode}
          </span>
        </div>
      </div>
      
      <div className="mt-auto pt-4">
        <button
          className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors font-medium text-sm"
          onClick={(e) => {
            e.stopPropagation()
            onSelect()
          }}
        >
          Send Topup
        </button>
      </div>
    </div>
  )
}


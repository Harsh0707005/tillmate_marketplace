"use client"

export default function GiftCardSkeleton() {
  return (
    <div className="border rounded bg-white p-4 flex flex-col animate-pulse">
      <div className="w-full h-40 bg-gray-200 rounded mb-3" />
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
      <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
      <div className="mt-auto pt-3">
        <div className="w-full h-9 bg-indigo-100 rounded" />
      </div>
    </div>
  )
}



"use client"

import Skeleton from './Skeleton'

export default function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <Skeleton height={14} width="60%" className="mb-2" />
                <Skeleton height={32} width="50%" className="mb-1" />
                <Skeleton height={12} width="40%" />
              </div>
              <Skeleton variant="circular" width={20} height={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Total Revenue Skeleton */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Skeleton height={14} width="30%" className="mb-2" />
            <Skeleton height={36} width="40%" className="mb-1" />
            <Skeleton height={12} width="25%" />
          </div>
          <Skeleton variant="circular" width={24} height={24} />
        </div>
      </div>

      {/* Top Merchants and Recent Transactions Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Merchants Skeleton */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <Skeleton height={20} width="40%" className="mb-4" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                <div className="flex items-center gap-3">
                  <Skeleton variant="circular" width={28} height={28} />
                  <div>
                    <Skeleton height={14} width={120} className="mb-1" />
                    <Skeleton height={12} width={150} />
                  </div>
                </div>
                <div className="text-right">
                  <Skeleton height={14} width={60} className="mb-1" />
                  <Skeleton height={12} width={40} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions Skeleton */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <Skeleton height={20} width="50%" className="mb-4" />
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                <div className="flex items-center gap-3">
                  <Skeleton variant="rectangular" width={32} height={32} className="rounded" />
                  <div>
                    <Skeleton height={14} width={100} className="mb-1" />
                    <Skeleton height={12} width={120} />
                  </div>
                </div>
                <div className="text-right">
                  <Skeleton height={14} width={60} className="mb-1" />
                  <Skeleton height={12} width={80} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table Skeleton */}
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <Skeleton height={20} width="30%" />
          <Skeleton height={14} width={80} />
        </div>
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-2.5 border-b border-gray-100">
              <Skeleton height={14} width={60} />
              <div className="flex items-center gap-2 flex-1">
                <Skeleton variant="rectangular" width={32} height={32} className="rounded" />
                <Skeleton height={14} width={150} />
              </div>
              <Skeleton height={14} width={100} />
              <Skeleton height={14} width={40} />
              <Skeleton height={14} width={60} />
              <Skeleton height={20} width={80} className="rounded" />
              <Skeleton height={14} width={100} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


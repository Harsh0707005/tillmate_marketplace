"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import LoadingSpinner from '@/components/LoadingSpinner'

interface SuperAdmin {
  id: number
  name: string
  email: string
  createdAt: string
  updatedAt: string
}

export default function AdminsPage() {
  const router = useRouter()
  const [admins, setAdmins] = useState<SuperAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [currentAdminId, setCurrentAdminId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [navigating, setNavigating] = useState(false)

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (authenticated) {
      fetchAdmins()
      fetchCurrentAdmin()
    }
  }, [authenticated])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/superadmin/me')
      if (res.ok) {
        const data = await res.json()
        setCurrentAdminId(data.superAdmin?.id || null)
        setAuthenticated(true)
      } else {
        setNavigating(true)
        router.push('/superadmin/login')
      }
    } catch (error) {
      setNavigating(true)
      router.push('/superadmin/login')
    } finally {
      setLoading(false)
    }
  }

  const fetchCurrentAdmin = async () => {
    try {
      const res = await fetch('/api/superadmin/me')
      if (res.ok) {
        const data = await res.json()
        setCurrentAdminId(data.superAdmin?.id || null)
      }
    } catch (error) {
      console.error('Failed to fetch current admin:', error)
    }
  }

  const fetchAdmins = async () => {
    try {
      const res = await fetch('/api/superadmin/admins')
      if (res.ok) {
        const data = await res.json()
        setAdmins(data.admins || [])
      }
    } catch (error) {
      console.error('Failed to fetch admins:', error)
    }
  }

  const handleDelete = async (admin: SuperAdmin) => {
    if (admin.id === currentAdminId) {
      alert('You cannot delete your own account')
      return
    }

    if (
      !confirm(
        `Are you sure you want to delete "${admin.name}" (${admin.email})? This action cannot be undone.`
      )
    ) {
      return
    }

    setDeletingId(admin.id)
    try {
      const res = await fetch(`/api/superadmin/admins/${admin.id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        fetchAdmins()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete admin')
      }
    } catch (error) {
      console.error('Failed to delete admin:', error)
      alert('Failed to delete admin')
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  if (!authenticated) {
    return null
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setNavigating(true)
                  router.push('/superadmin')
                }}
                disabled={navigating}
                className="px-4 py-2 text-gray-600 hover:text-gray-900 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {navigating ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                    Loading...
                  </span>
                ) : (
                  '← Back to Dashboard'
                )}
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Super Admins</h1>
            </div>
            <Link
              href="/superadmin/create-admin"
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Create Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {admins.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                No super admins found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Get started by creating your first super admin
              </p>
              <Link
                href="/superadmin/create-admin"
                className="mt-6 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Create Admin
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    All Super Admins ({admins.length})
                  </h2>
                </div>
              </div>
              <div className="divide-y divide-gray-200">
                {admins.map((admin) => (
                  <div
                    key={admin.id}
                    className="px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                            <span className="text-indigo-600 font-semibold text-sm">
                              {admin.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-semibold text-gray-900">
                                {admin.name}
                              </h3>
                              {admin.id === currentAdminId && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-0.5">
                              {admin.email}
                            </p>
                            <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                              <span>
                                Created {formatDate(admin.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {admin.id !== currentAdminId && (
                          <button
                            onClick={() => handleDelete(admin)}
                            disabled={deletingId === admin.id}
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Delete Admin"
                          >
                            {deletingId === admin.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                            ) : (
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


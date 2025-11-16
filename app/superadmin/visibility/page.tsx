"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Toggle {
  id: string
  key: string
  label: string | null
  description: string | null
  enabled: boolean
}

export default function VisibilityPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [toggles, setToggles] = useState<Toggle[]>([])
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (authenticated) {
      fetchToggles()
    }
  }, [authenticated])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/superadmin/me')
      if (res.ok) {
        setAuthenticated(true)
      } else {
        router.push('/superadmin/login')
      }
    } catch (error) {
      router.push('/superadmin/login')
    } finally {
      setLoading(false)
    }
  }

  const fetchToggles = async () => {
    try {
      const res = await fetch('/api/superadmin/visibility')
      if (res.ok) {
        const data = await res.json()
        setToggles(data.toggles || [])
      }
    } catch (error) {
      console.error('Failed to fetch toggles:', error)
    }
  }

  const handleToggle = async (key: string, currentEnabled: boolean) => {
    setUpdating(key)
    try {
      const res = await fetch('/api/superadmin/visibility', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, enabled: !currentEnabled }),
      })

      if (res.ok) {
        await fetchToggles()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to update toggle')
      }
    } catch (error) {
      console.error('Failed to update toggle:', error)
      alert('Failed to update toggle')
    } finally {
      setUpdating(null)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/superadmin/logout', { method: 'POST' })
    router.push('/superadmin/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!authenticated) {
    return null
  }

  // Group toggles by category
  const physicalToggles = toggles.filter(t => t.key === 'physical_items_enabled')
  const digitalToggles = toggles.filter(t => 
    t.key === 'digital_items_enabled' || 
    t.key === 'gift_cards_enabled' || 
    t.key === 'topups_enabled'
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/superadmin')}
              className="px-4 py-2 text-gray-600 hover:text-gray-900"
            >
              ← Back to Dashboard
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Visibility Settings</h1>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Physical Items Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Physical Items</h2>
          <p className="text-sm text-gray-600 mb-4">
            Control the visibility of physical items across the marketplace. When disabled, physical items links will be hidden from merchants and the header.
          </p>
          {physicalToggles.map((toggle) => (
            <div key={toggle.id} className="flex items-center justify-between py-3 border-b border-gray-200 last:border-b-0">
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">
                  {toggle.label || toggle.key}
                </h3>
                {toggle.description && (
                  <p className="text-sm text-gray-600 mt-1">{toggle.description}</p>
                )}
              </div>
              <button
                onClick={() => handleToggle(toggle.key, toggle.enabled)}
                disabled={updating === toggle.key}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  toggle.enabled ? 'bg-indigo-600' : 'bg-gray-300'
                } ${updating === toggle.key ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    toggle.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        {/* Digital Items Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Digital Items</h2>
          <p className="text-sm text-gray-600 mb-4">
            Control the visibility of digital items and their sub-features (gift cards and mobile topups).
          </p>
          
          {/* Digital Items Main Toggle */}
          {digitalToggles
            .filter(t => t.key === 'digital_items_enabled')
            .map((toggle) => (
              <div key={toggle.id} className="flex items-center justify-between py-3 border-b border-gray-200 mb-4">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">
                    {toggle.label || toggle.key}
                  </h3>
                  {toggle.description && (
                    <p className="text-sm text-gray-600 mt-1">{toggle.description}</p>
                  )}
                </div>
                <button
                  onClick={() => handleToggle(toggle.key, toggle.enabled)}
                  disabled={updating === toggle.key}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    toggle.enabled ? 'bg-indigo-600' : 'bg-gray-300'
                  } ${updating === toggle.key ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      toggle.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}

          {/* Digital Sub-features */}
          <div className="ml-6 pl-6 border-l-2 border-gray-200 space-y-4">
            <h3 className="text-lg font-medium text-gray-800 mt-2 mb-2">Sub-features</h3>
            {digitalToggles
              .filter(t => t.key !== 'digital_items_enabled')
              .map((toggle) => (
                <div key={toggle.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">
                      {toggle.label || toggle.key}
                    </h4>
                    {toggle.description && (
                      <p className="text-sm text-gray-600 mt-1">{toggle.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleToggle(toggle.key, toggle.enabled)}
                    disabled={updating === toggle.key}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      toggle.enabled ? 'bg-indigo-600' : 'bg-gray-300'
                    } ${updating === toggle.key ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        toggle.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
          </div>
        </div>

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> When physical items are disabled, the "Browse Physical Items" link will be hidden from merchant pages. 
            When digital items are disabled, the entire digital section will be hidden. 
            Gift cards and mobile topups can be toggled independently within the digital section.
          </p>
        </div>
      </div>
    </div>
  )
}


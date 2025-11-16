"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function StripeConfigPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [saving, setSaving] = useState(false)
  const [navigating, setNavigating] = useState(false)
  const [config, setConfig] = useState({
    environment: 'development' as 'development' | 'production',
    dev: {
      publishableKey: '',
      secretKey: '',
      webhookSecret: '',
      hasSecretKey: false,
      hasWebhookSecret: false,
    },
    prod: {
      publishableKey: '',
      secretKey: '',
      webhookSecret: '',
      hasSecretKey: false,
      hasWebhookSecret: false,
    },
  })
  const [showSecrets, setShowSecrets] = useState({
    devSecretKey: false,
    devWebhookSecret: false,
    prodSecretKey: false,
    prodWebhookSecret: false,
  })

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (authenticated) {
      fetchConfig()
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

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/superadmin/stripe-config')
      if (res.ok) {
        const data = await res.json()
        setConfig({
          environment: data.environment || 'development',
          dev: {
            publishableKey: data.dev?.publishableKey || '',
            secretKey: '',
            webhookSecret: '',
            hasSecretKey: data.dev?.hasSecretKey || false,
            hasWebhookSecret: data.dev?.hasWebhookSecret || false,
          },
          prod: {
            publishableKey: data.prod?.publishableKey || '',
            secretKey: '',
            webhookSecret: '',
            hasSecretKey: data.prod?.hasSecretKey || false,
            hasWebhookSecret: data.prod?.hasWebhookSecret || false,
          },
        })
      }
    } catch (error) {
      console.error('Failed to fetch config:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/superadmin/stripe-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment: config.environment,
          dev: {
            publishableKey: config.dev.publishableKey || undefined,
            secretKey: config.dev.secretKey || undefined,
            webhookSecret: config.dev.webhookSecret || undefined,
          },
          prod: {
            publishableKey: config.prod.publishableKey || undefined,
            secretKey: config.prod.secretKey || undefined,
            webhookSecret: config.prod.webhookSecret || undefined,
          },
        }),
      })

      if (res.ok) {
        alert('Stripe configuration updated successfully!')
        await fetchConfig()
        // Clear password fields after successful save
        setConfig((prev) => ({
          ...prev,
          dev: { ...prev.dev, secretKey: '', webhookSecret: '' },
          prod: { ...prev.prod, secretKey: '', webhookSecret: '' },
        }))
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to update configuration')
      }
    } catch (error) {
      console.error('Failed to update config:', error)
      alert('Failed to update configuration')
    } finally {
      setSaving(false)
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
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
            <h1 className="text-2xl font-bold text-gray-900">Stripe Configuration</h1>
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
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Stripe API Settings
            </h2>
            <p className="text-sm text-gray-600 mb-6">
              Configure your Stripe API keys for development and production environments. 
              Switch between environments without re-entering keys. Changes take effect immediately.
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Environment Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Environment *
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="environment"
                      value="development"
                      checked={config.environment === 'development'}
                      onChange={(e) =>
                        setConfig({ ...config, environment: e.target.value as 'development' })
                      }
                      className="mr-2"
                    />
                    <div className="font-medium">Development</div>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="environment"
                      value="production"
                      checked={config.environment === 'production'}
                      onChange={(e) =>
                        setConfig({ ...config, environment: e.target.value as 'production' })
                      }
                      className="mr-2"
                    />
                    <div className="font-medium">Production</div>
                  </label>
                </div>
              </div>

              {/* Keys Section - shows based on selected environment */}
              {config.environment === 'development' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Publishable Key *
                    </label>
                    <input
                      type="text"
                      value={config.dev.publishableKey}
                      onChange={(e) => setConfig({ ...config, dev: { ...config.dev, publishableKey: e.target.value } })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="pk_test_..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Secret Key {config.dev.hasSecretKey && <span className="text-gray-500 font-normal">(leave blank to keep current)</span>}
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.devSecretKey ? 'text' : 'password'}
                        value={config.dev.secretKey}
                        onChange={(e) => setConfig({ ...config, dev: { ...config.dev, secretKey: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                        placeholder={config.dev.hasSecretKey ? 'Enter new secret key' : 'sk_test_...'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets({ ...showSecrets, devSecretKey: !showSecrets.devSecretKey })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showSecrets.devSecretKey ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Webhook Secret {config.dev.hasWebhookSecret && <span className="text-gray-500 font-normal">(leave blank to keep current)</span>}
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.devWebhookSecret ? 'text' : 'password'}
                        value={config.dev.webhookSecret}
                        onChange={(e) => setConfig({ ...config, dev: { ...config.dev, webhookSecret: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                        placeholder={config.dev.hasWebhookSecret ? 'Enter new webhook secret' : 'whsec_...'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets({ ...showSecrets, devWebhookSecret: !showSecrets.devWebhookSecret })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showSecrets.devWebhookSecret ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Publishable Key *
                    </label>
                    <input
                      type="text"
                      value={config.prod.publishableKey}
                      onChange={(e) => setConfig({ ...config, prod: { ...config.prod, publishableKey: e.target.value } })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="pk_live_..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Secret Key {config.prod.hasSecretKey && <span className="text-gray-500 font-normal">(leave blank to keep current)</span>}
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.prodSecretKey ? 'text' : 'password'}
                        value={config.prod.secretKey}
                        onChange={(e) => setConfig({ ...config, prod: { ...config.prod, secretKey: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                        placeholder={config.prod.hasSecretKey ? 'Enter new secret key' : 'sk_live_...'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets({ ...showSecrets, prodSecretKey: !showSecrets.prodSecretKey })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showSecrets.prodSecretKey ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Webhook Secret {config.prod.hasWebhookSecret && <span className="text-gray-500 font-normal">(leave blank to keep current)</span>}
                    </label>
                    <div className="relative">
                      <input
                        type={showSecrets.prodWebhookSecret ? 'text' : 'password'}
                        value={config.prod.webhookSecret}
                        onChange={(e) => setConfig({ ...config, prod: { ...config.prod, webhookSecret: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                        placeholder={config.prod.hasWebhookSecret ? 'Enter new webhook secret' : 'whsec_...'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecrets({ ...showSecrets, prodWebhookSecret: !showSecrets.prodWebhookSecret })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showSecrets.prodWebhookSecret ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setNavigating(true)
                    router.push('/superadmin')
                  }}
                  disabled={navigating || saving}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>

            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong>Leave blank to keep existing values.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


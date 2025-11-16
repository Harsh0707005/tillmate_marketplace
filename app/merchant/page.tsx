"use client"
import React, { useEffect, useState } from 'react'
import MerchantToggleRow from '@/components/MerchantToggleRow'
import Header from '@/components/Header'

export default function MerchantPage() {
  const [toggles, setToggles] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [isDigitalPageEnabled, setIsDigitalPageEnabled] = useState(false)
  const [digitalPageLoading, setDigitalPageLoading] = useState(true)

  async function load() {
    setLoading(true)
    const res = await fetch('/api/merchant/toggles')
    const json = await res.json()
    setToggles(json.data || [])
    setLoading(false)
  }

  async function loadSettings() {
    try {
      const res = await fetch('/api/merchant/settings/digital-page')
      const data = await res.json()
      setIsDigitalPageEnabled(data.enabled)
    } catch (error) {
      console.error('Error loading settings:', error)
    } finally {
      setDigitalPageLoading(false)
    }
  }

  async function createToggle() {
    if (!newKey) return alert('key required')
    await fetch('/api/merchant/toggles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: newKey }) })
    setNewKey('')
    load()
  }

  async function toggleDigitalPage() {
    setDigitalPageLoading(true)
    try {
      const newState = !isDigitalPageEnabled
      await fetch('/api/merchant/settings/digital-page', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: newState })
      })
      setIsDigitalPageEnabled(newState)
    } catch (error) {
      console.error('Error updating settings:', error)
    } finally {
      setDigitalPageLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => { loadSettings() }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">Merchant - Feature Toggles</h1>

      <div className="mb-4 flex gap-2">
        <input className="input-field" placeholder="toggle_key" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
        <button className="btn btn-primary" onClick={createToggle}>Create</button>
        <button className="btn" onClick={load}>Refresh</button>
      </div>

      {loading ? <div>Loading…</div> : (
        <div className="grid gap-3">
          {toggles.map((t) => (
            <MerchantToggleRow key={t.id} toggle={t} onUpdated={load} onDeleted={load} />
          ))}
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6 max-w-2xl mt-6">
        <h2 className="text-xl font-semibold mb-4">Page Settings</h2>
        
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <h3 className="font-medium">Digital Page</h3>
            <p className="text-sm text-gray-500">Enable or disable the digital gift cards page</p>
          </div>
          <button
            onClick={toggleDigitalPage}
            disabled={digitalPageLoading}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
              isDigitalPageEnabled ? 'bg-indigo-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isDigitalPageEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
      </div>
    </div>
  )
}

"use client"
import React, { useState } from 'react'

type Toggle = {
  id: string
  key: string
  label?: string
  description?: string
  enabled: boolean
}

export default function MerchantToggleRow({ toggle, onUpdated, onDeleted }: { toggle: Toggle; onUpdated?: () => void; onDeleted?: () => void }) {
  const [editing, setEditing] = useState(false)
  const [label, setLabel] = useState(toggle.label || '')
  const [description, setDescription] = useState(toggle.description || '')
  const [enabled, setEnabled] = useState(toggle.enabled)

  async function save() {
    await fetch('/api/merchant/toggles', { method: 'PUT', body: JSON.stringify({ id: toggle.id, key: toggle.key, label, description, enabled }), headers: { 'Content-Type': 'application/json' } })
    setEditing(false)
    onUpdated?.()
  }

  async function remove() {
    if (!confirm('Delete toggle?')) return
    await fetch('/api/merchant/toggles?id=' + toggle.id, { method: 'DELETE' })
    onDeleted?.()
  }

  return (
    <div className="flex items-center gap-4 p-3 border rounded">
      <div className="flex-1">
        <div className="font-medium">{toggle.key}</div>
        {editing ? (
          <>
            <input className="input-field mt-2 w-full" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" />
            <input className="input-field mt-2 w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" />
          </>
        ) : (
          <div className="text-sm text-muted-foreground">{toggle.label || <em className="text-xs">no label</em>}</div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {editing ? (
          <button className="btn btn-primary" onClick={save}>Save</button>
        ) : (
          <button className="btn" onClick={() => setEditing(true)}>Edit</button>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          <span className="text-sm">Enabled</span>
        </label>
        <button className="text-sm text-destructive" onClick={remove}>Delete</button>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import SuperAdminSidebar from '@/components/SuperAdminSidebar'
import LoadingSpinner from '@/components/LoadingSpinner'

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)

  useEffect(() => {
    // Don't check auth on login page - just render children directly
    if (pathname === '/superadmin/login') {
      setLoading(false)
      setAuthenticated(false)
      return
    }
    checkAuth()
  }, [pathname])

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

  const handleLogout = async () => {
    await fetch('/api/superadmin/logout', { method: 'POST' })
    router.push('/superadmin/login')
  }

  // Don't show sidebar or auth check on login page - render children directly
  if (pathname === '/superadmin/login') {
    return <>{children}</>
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!authenticated) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <SuperAdminSidebar onLogout={handleLogout} />
      <div className="flex-1 flex flex-col overflow-hidden ml-64">
        {children}
      </div>
    </div>
  )
}


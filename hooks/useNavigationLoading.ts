import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

export function useNavigationLoading() {
  const router = useRouter()
  const [navigating, setNavigating] = useState(false)
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null)

  const navigate = useCallback((path: string) => {
    setNavigating(true)
    setNavigatingTo(path)
    router.push(path)
    // Reset after a delay to allow navigation to complete
    setTimeout(() => {
      setNavigating(false)
      setNavigatingTo(null)
    }, 500)
  }, [router])

  return {
    navigating,
    navigatingTo,
    navigate,
  }
}


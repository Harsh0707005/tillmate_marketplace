"use client"
import useSWR from 'swr'

type Toggle = {
  id: string
  key: string
  label?: string
  description?: string
  enabled: boolean
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function useToggles() {
  const { data, error, mutate } = useSWR('/api/merchant/toggles', fetcher, { revalidateOnFocus: false })

  const toggles: Toggle[] = data?.data || []

  const isLoading = !data && !error

  const get = (key: string) => toggles.find((t) => t.key === key)?.enabled ?? false

  return { toggles, isLoading, error, get, mutate }
}

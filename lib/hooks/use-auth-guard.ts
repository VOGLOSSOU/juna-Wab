'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store/auth'

export function useAuthGuard(redirectTo = '/auth/login', options: { redirect?: boolean } = {}) {
  const shouldRedirect = options.redirect !== false
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated || !shouldRedirect) return
    if (!isAuthenticated) {
      router.replace(`${redirectTo}?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`)
    }
  }, [hydrated, isAuthenticated, router, redirectTo, shouldRedirect])

  return { isAuthenticated, hydrated }
}

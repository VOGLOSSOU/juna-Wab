'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AccountSignInPrompt } from '@/components/auth/account-sign-in-prompt'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getMyBonPlanOrders } from '@/lib/api/bon-plan'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { formatPrice, formatDate, BON_PLAN_ORDER_STATUS_LABELS, BON_PLAN_ORDER_STATUS_COLORS } from '@/lib/utils'
import type { BonPlanOrder } from '@/types'

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-white p-5" aria-hidden="true">
      <div className="h-4 w-2/3 rounded bg-surface-grey mb-3" />
      <div className="h-3 w-1/2 rounded bg-surface-grey mb-5" />
      <div className="h-2 w-full rounded-full bg-surface-grey" />
    </div>
  )
}

export default function MyBonPlansPage() {
  const { isAuthenticated, hydrated } = useAuthGuard(undefined, { redirect: false })
  const { user } = useAuthStore()
  const isProvider = user?.role === 'PROVIDER'
  const accountId = user?.id
  const accountRef = useRef(accountId)
  accountRef.current = accountId
  const guard = useRef(createRequestGuard())
  const [scopeAccount, setScopeAccount] = useState(accountId)

  const [orders, setOrders] = useState<BonPlanOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  function load() {
    const owner = accountId, version = guard.current.next()
    setScopeAccount(owner); setLoading(true); setError(false)
    getMyBonPlanOrders().then(data => {
      if (guard.current.isCurrent(version) && accountRef.current === owner) setOrders(data)
    }).catch(() => {
      if (guard.current.isCurrent(version) && accountRef.current === owner) setError(true)
    }).finally(() => {
      if (guard.current.isCurrent(version) && accountRef.current === owner) setLoading(false)
    })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated || isProvider) return
    load()
    const requestGuard = guard.current
    return () => { requestGuard.next() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, hydrated, isAuthenticated, isProvider])

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible' && hydrated && isAuthenticated && !isProvider) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId, hydrated, isAuthenticated, isProvider])

  if (!hydrated) return <p className="p-10 text-center">Chargement...</p>
  if (!isAuthenticated) return <AccountSignInPrompt title="Retrouvez vos Bons plans" message="Connectez-vous pour suivre vos commandes et vos paiements en cours." returnTo="/profile/bons-plans" />
  if (!isProvider && scopeAccount !== accountId) return <p className="p-10 text-center">Chargement...</p>

  if (isProvider) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/profile" className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
          </Link>
          <h1 className="text-2xl font-semibold">Mes Bons plans</h1>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </div>
          <p className="font-semibold text-text-primary">Compte prestataire</p>
          <p className="text-sm text-text-secondary max-w-xs">Les Bons plans sont réservés aux clients. Gérez vos commandes Bons plans reçues depuis votre dashboard.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/profile" className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </Link>
        <h1 className="text-2xl font-semibold">Mes Bons plans</h1>
      </div>

      {loading && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center gap-4 py-16 text-text-secondary text-center">
          <p className="text-sm">Impossible de charger vos commandes. Vérifiez votre connexion.</p>
          <button onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
        </div>
      )}

      {!loading && !error && (
        orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-grey flex items-center justify-center text-text-light">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
            </div>
            <div>
              <p className="font-medium text-text-primary">Aucune commande Bons plans pour le moment</p>
              <p className="text-sm text-text-secondary mt-1">Commandez un plat sans engagement chez le restaurant de votre choix.</p>
            </div>
            <Link href="/bons-plans" className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-primary-light transition-colors">
              Découvrir Les Bons plans
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map(order => {
              const mainLine = order.lines?.find(l => l.role === 'MAIN')
              return (
                <Link key={order.id} href={`/profile/bons-plans/${order.id}`} className="block rounded-2xl border border-border bg-white shadow-sm transition-shadow hover:shadow-md p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-text-primary truncate">{mainLine?.mealNameSnapshot ?? 'Commande'}</h2>
                      <p className="text-sm text-text-secondary truncate">{order.provider?.businessName}</p>
                    </div>
                    <span className="flex-shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: BON_PLAN_ORDER_STATUS_COLORS[order.status] }}>
                      {BON_PLAN_ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-text-light">
                    <span>{order.orderNumber}</span>
                    <span>{formatDate(order.createdAt, true)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-divider">
                    <span className="text-sm font-bold text-accent">{formatPrice(order.totalAmount)}</span>
                    <span className="text-sm font-semibold text-primary">Voir →</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}

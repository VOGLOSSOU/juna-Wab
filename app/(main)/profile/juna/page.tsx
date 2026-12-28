'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AccountSignInPrompt } from '@/components/auth/account-sign-in-prompt'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getMyJunaPurchases, getMyJunaOrders } from '@/lib/api/juna'
import { formatPrice, formatDate, JUNA_ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import type { JunaPurchase, JunaOrder } from '@/types'

type Tab = 'PASSES' | 'ORDERS'

function daysLeft(expiresAt: string): number {
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000)
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-white p-5" aria-hidden="true">
      <div className="h-4 w-2/3 rounded bg-surface-grey mb-3" />
      <div className="h-3 w-1/2 rounded bg-surface-grey mb-5" />
      <div className="h-2 w-full rounded-full bg-surface-grey" />
    </div>
  )
}

export default function MyJunaPage() {
  const { isAuthenticated, hydrated } = useAuthGuard(undefined, { redirect: false })
  const { user } = useAuthStore()
  const isProvider = user?.role === 'PROVIDER'
  const accountId = user?.id
  const ownerRef = useRef(accountId)
  ownerRef.current = accountId
  const guard = useRef(createRequestGuard())
  const [scopeAccount, setScopeAccount] = useState(accountId)

  const [tab, setTab] = useState<Tab>('PASSES')
  const [purchases, setPurchases] = useState<JunaPurchase[]>([])
  const [orders, setOrders] = useState<JunaOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  function load() {
    if (!hydrated || !isAuthenticated || !accountId || isProvider) return
    const owner = accountId, version = guard.current.next()
    setScopeAccount(owner); setLoading(true); setError(false)
    Promise.all([getMyJunaPurchases(), getMyJunaOrders()])
      .then(([p, o]) => { if (guard.current.isCurrent(version) && ownerRef.current === owner) { setPurchases(p); setOrders(o) } })
      .catch(() => { if (guard.current.isCurrent(version) && ownerRef.current === owner) setError(true) })
      .finally(() => { if (guard.current.isCurrent(version) && ownerRef.current === owner) setLoading(false) })
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !accountId || isProvider) return
    load()
    const currentGuard = guard.current
    return () => { currentGuard.next() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, isProvider, accountId])

  if (!hydrated) return <p className="p-10 text-center">Chargement...</p>
  if (!isAuthenticated) return <AccountSignInPrompt title="Retrouvez vos pass Juna" message="Connectez-vous pour consulter vos pass, vos crédits restants et vos commandes." returnTo="/profile/juna" />
  if (!isProvider && scopeAccount !== accountId) return <p className="p-10 text-center">Chargement...</p>

  if (isProvider) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/profile" className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
          </Link>
          <h1 className="text-2xl font-semibold">Mon Juna</h1>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </div>
          <p className="font-semibold text-text-primary">Compte prestataire</p>
          <p className="text-sm text-text-secondary max-w-xs">Le pass Le Juna est réservé aux clients. Gérez vos commandes Juna reçues depuis votre dashboard.</p>
        </div>
      </div>
    )
  }

  const activeCount = purchases.filter(p => new Date(p.expiresAt).getTime() > Date.now() && p.mealsRemaining > 0).length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10">

      <div className="flex items-center gap-3 mb-6">
        <Link href="/profile" className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </Link>
        <h1 className="text-2xl font-semibold">Mon Juna</h1>
      </div>

      <div className="flex gap-2 mb-6 bg-surface-grey rounded-xl p-1">
        <button onClick={() => setTab('PASSES')} className={`flex-1 h-10 rounded-lg text-sm font-medium transition-colors ${tab === 'PASSES' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary'}`}>
          Mes pass {purchases.length > 0 && `(${activeCount})`}
        </button>
        <button onClick={() => setTab('ORDERS')} className={`flex-1 h-10 rounded-lg text-sm font-medium transition-colors ${tab === 'ORDERS' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary'}`}>
          Mes commandes {orders.length > 0 && `(${orders.length})`}
        </button>
      </div>

      {loading && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center gap-4 py-16 text-text-secondary text-center">
          <p className="text-sm">Impossible de charger votre Juna. Vérifiez votre connexion.</p>
          <button onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
        </div>
      )}

      {!loading && !error && tab === 'PASSES' && (
        purchases.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-grey flex items-center justify-center text-text-light">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
                <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
              </svg>
            </div>
            <div>
              <p className="font-medium text-text-primary">Vous n&apos;avez pas encore de pass Le Juna</p>
              <p className="text-sm text-text-secondary mt-1">Achetez un pass pour commander vos plats chez plusieurs restaurants, sans engagement de planning.</p>
            </div>
            <Link href="/juna" className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-primary-light transition-colors">
              Découvrir Le Juna
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {purchases.map(purchase => {
              const expired = new Date(purchase.expiresAt).getTime() <= Date.now()
              const exhausted = purchase.mealsRemaining <= 0
              const left = daysLeft(purchase.expiresAt)
              const progress = purchase.mealsTotal > 0 ? Math.round((purchase.mealsRemaining / purchase.mealsTotal) * 100) : 0
              return (
                <Link key={purchase.id} href={`/profile/juna/${purchase.id}`} className="block rounded-2xl border border-border bg-white shadow-sm transition-shadow hover:shadow-md p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h2 className="font-semibold text-text-primary">{purchase.checkout.offerNameSnapshot ?? 'Le Juna'}</h2>
                    {(expired || exhausted) ? (
                      <span className="flex-shrink-0 text-xs font-medium px-2.5 py-0.5 rounded-full bg-surface-grey text-text-secondary">
                        {expired ? 'Expiré' : 'Épuisé'}
                      </span>
                    ) : (
                      <span className="flex-shrink-0 text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary-surface text-primary">
                        {left <= 0 ? "Expire aujourd'hui" : `${left} j restant${left > 1 ? 's' : ''}`}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex-1 h-2 rounded-full bg-surface-grey overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-text-primary flex-shrink-0">{purchase.mealsRemaining}/{purchase.mealsTotal}</span>
                  </div>
                  <p className="text-xs text-text-secondary">Expire le {formatDate(purchase.expiresAt)}</p>
                </Link>
              )
            })}
          </div>
        )
      )}

      {!loading && !error && tab === 'ORDERS' && (
        orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-grey flex items-center justify-center text-text-light">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
              </svg>
            </div>
            <div>
              <p className="font-medium text-text-primary">Aucune commande Juna</p>
              <p className="text-sm text-text-secondary mt-1">Commandez un plat depuis l&apos;un de vos pass pour le voir apparaître ici.</p>
            </div>
            {purchases.length > 0 && (
              <Link href={`/profile/juna/${purchases[0].id}`} className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-primary-light transition-colors">
                Commander un plat
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map(order => (
              <Link key={order.id} href={`/profile/juna/orders/${order.id}`} className="block rounded-2xl border border-border bg-white shadow-sm transition-shadow hover:shadow-md p-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-text-primary truncate">{order.mealNameSnapshot ?? 'Plat'}</h2>
                    <p className="text-sm text-text-secondary truncate">{order.junaProviderNameSnapshot}</p>
                  </div>
                  <span className="flex-shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: ORDER_STATUS_COLORS[order.status] }}>
                    {JUNA_ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-text-light">
                  <span>{order.orderNumber}</span>
                  <span>{formatDate(order.createdAt, true)}</span>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-divider">
                  <span className="text-sm font-bold text-accent">{formatPrice(order.amount, order.currency)}</span>
                  <span className="text-sm font-semibold text-primary">Voir →</span>
                </div>
              </Link>
            ))}
          </div>
        )
      )}
    </div>
  )
}

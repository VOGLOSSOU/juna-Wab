'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { useAuthStore } from '@/lib/store/auth'
import { getProviderProfile } from '@/lib/api/auth'
import { getProviderOrders } from '@/lib/api/orders'
import { getProviderSubscriptions } from '@/lib/api/subscriptions'
import { getMyMeals } from '@/lib/api/meals'
import { getReceivedProposals } from '@/lib/api/proposals'
import { getProviderJunaOrders } from '@/lib/api/juna'
import { getProviderBonPlanOrders } from '@/lib/api/bon-plan'
import { StatusBadge } from '@/components/ui/status-badge'
import { providerAmountFromOrder, formatPrice, formatDate } from '@/lib/utils'
import type { Provider, Order, Subscription, Meal, SubscriptionProposal, JunaOrder, BonPlanOrder } from '@/types'

export default function DashboardPage() {
  const { isAuthenticated, hydrated } = useAuthGuard('/auth/login')
  const { isProvider } = useAuthStore()
  const router = useRouter()
  const [provider, setProvider] = useState<Provider | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [meals, setMeals] = useState<Meal[]>([])
  const [proposals, setProposals] = useState<SubscriptionProposal[]>([])
  const [junaOrders, setJunaOrders] = useState<JunaOrder[]>([])
  const [bonPlanOrders, setBonPlanOrders] = useState<BonPlanOrder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    if (!isProvider) {
      router.replace('/profile')
      return
    }
    Promise.all([
      getProviderProfile().catch(() => null),
      getProviderOrders().catch(() => []),
      getProviderSubscriptions().catch(() => []),
      getMyMeals().catch(() => []),
      getReceivedProposals('PENDING').catch(() => []),
      getProviderJunaOrders().catch(() => []),
      getProviderBonPlanOrders().catch(() => []),
    ]).then(([prov, ords, subs, mls, props, junaOrds, bonPlanOrds]) => {
      setProvider(prov)
      setOrders(ords as Order[])
      setSubscriptions(subs as Subscription[])
      setMeals(mls as Meal[])
      setProposals(props as SubscriptionProposal[])
      setJunaOrders(junaOrds as JunaOrder[])
      setBonPlanOrders(bonPlanOrds as BonPlanOrder[])
    }).finally(() => setLoading(false))
  }, [hydrated, isAuthenticated, isProvider, router])

  if (!hydrated || !isAuthenticated || loading) {
    return (
      <div className="max-w-content mx-auto px-6 py-12">
        <div className="h-8 w-48 bg-surface-grey rounded animate-pulse mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-white rounded-xl border border-border animate-pulse" />)}
        </div>
      </div>
    )
  }

  const activeSubscriptions = subscriptions.filter(s => s.isActive)
  const recentOrders = orders.slice(0, 5)
  const pendingJunaOrders = junaOrders.filter(o => o.status === 'PENDING')
  const pendingBonPlanOrders = bonPlanOrders.filter(o => o.status === 'PAID')

  const stats = [
    { label: 'Commandes Juna en attente', value: pendingJunaOrders.length, href: '/dashboard/juna-orders', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>, color: pendingJunaOrders.length > 0 ? 'text-accent' : 'text-primary' },
    { label: 'Commandes Bons plans en attente', value: pendingBonPlanOrders.length, href: '/dashboard/bon-plan-orders', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>, color: pendingBonPlanOrders.length > 0 ? 'text-accent' : 'text-primary' },
    { label: 'Abonnements actifs', value: activeSubscriptions.length, href: '/dashboard/subscriptions', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>, color: 'text-primary' },
    { label: 'Total commandes', value: orders.length, href: '/dashboard/orders', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>, color: 'text-text-secondary' },
    { label: 'Propositions en attente', value: proposals.length, href: '/dashboard/proposals', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>, color: 'text-accent' },
  ]

  return (
    <div className="max-w-content mx-auto px-6 py-10 flex flex-col gap-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-large font-semibold">Tableau de bord</h1>
          {provider && (
            <p className="text-text-secondary text-sm mt-1">
              {provider.businessName}
              {provider.status === 'PENDING' && <span className="ml-2 text-accent text-xs font-medium">(En attente de validation)</span>}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/stats" title="Statistiques" className="w-10 h-10 rounded-lg border border-border flex items-center justify-center text-text-secondary hover:bg-surface-grey hover:text-text-primary transition-colors flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </Link>
          <Link href="/dashboard/profile" title="Mon profil" className="w-10 h-10 rounded-lg border border-border flex items-center justify-center text-text-secondary hover:bg-surface-grey hover:text-text-primary transition-colors flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </Link>
          <Link href="/dashboard/settings" title="Paramètres" className="w-10 h-10 rounded-lg border border-border flex items-center justify-center text-text-secondary hover:bg-surface-grey hover:text-text-primary transition-colors flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
          </Link>
          <Link href="/dashboard/subscriptions/new" className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nouvel abonnement
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="bg-white rounded-xl border border-border p-5 hover:shadow-sm transition-shadow flex flex-col gap-3">
            <div className={`${stat.color}`}>{stat.icon}</div>
            <div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-text-secondary mt-0.5">{stat.label}</p>
            </div>
          </Link>
        ))}
        <Link href="/dashboard/settings" className="bg-white rounded-xl border border-border p-5 hover:shadow-sm transition-shadow flex flex-col gap-3">
          <div className="text-text-secondary"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg></div>
          <div>
            <p className="text-sm font-semibold text-text-primary">Paramètres</p>
            <p className="text-xs text-text-secondary mt-0.5">Numéro de versement, profil</p>
          </div>
        </Link>
      </div>

      {/* Commandes récentes */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-semibold">Commandes récentes</h2>
          <Link href="/dashboard/orders" className="text-primary text-sm font-medium hover:underline">Voir tout</Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="py-12 text-center text-text-secondary text-sm">Aucune commande reçue pour l&apos;instant.</div>
        ) : (
          <div className="divide-y divide-border">
            {recentOrders.map((order) => (
              <Link key={order.id} href={`/dashboard/orders/${order.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-surface-grey transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{order.orderNumber ?? order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-xs text-text-secondary mt-0.5">{order.user?.name ?? '—'} • {formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right"><p className="text-xs text-text-secondary">Votre part hors livraison</p><span className="font-semibold text-sm text-primary">{formatPrice(providerAmountFromOrder(order), order.currency)}</span></div>
                  <StatusBadge status={order.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Navigation rapide */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { href: '/dashboard/juna-orders', label: 'Commandes Le Juna', desc: `${junaOrders.length} commande${junaOrders.length !== 1 ? 's' : ''} reçue${junaOrders.length !== 1 ? 's' : ''}`, icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg> },
          { href: '/dashboard/bon-plan-orders', label: 'Commandes Bons plans', desc: `${bonPlanOrders.length} commande${bonPlanOrders.length !== 1 ? 's' : ''} reçue${bonPlanOrders.length !== 1 ? 's' : ''}`, icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg> },
          { href: '/dashboard/active-subscriptions', label: 'Abonnés actifs', desc: 'Voir tous vos abonnés en cours', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg> },
          { href: '/dashboard/payouts', label: 'Mes versements', desc: 'Paiements reçus et suivi automatique', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg> },
          { href: '/dashboard/subscriptions', label: 'Gérer mes abonnements', desc: `${subscriptions.length} abonnement${subscriptions.length !== 1 ? 's' : ''}`, icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg> },
          { href: '/dashboard/meals', label: 'Gérer mes plats', desc: `${meals.length} plat${meals.length !== 1 ? 's' : ''}`, icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg> },
          { href: '/dashboard/proposals', label: 'Propositions reçues', desc: `${proposals.length} en attente`, icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
          { href: '/dashboard/profile', label: 'Mon profil prestataire', desc: 'Modifier mes informations', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="bg-white rounded-xl border border-border p-5 hover:shadow-sm transition-shadow flex items-center gap-4">
            <div className="text-primary">{item.icon}</div>
            <div>
              <p className="font-semibold text-sm">{item.label}</p>
              <p className="text-xs text-text-secondary">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

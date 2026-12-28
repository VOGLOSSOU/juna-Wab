'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { AccountSignInPrompt } from '@/components/auth/account-sign-in-prompt'
import { useAuthGuard } from '@/lib/hooks/use-auth-guard'
import { getJunaPurchase } from '@/lib/api/juna'
import { formatDate, getInitials } from '@/lib/utils'
import { isNotFoundError } from '@/lib/utils/api-error'
import type { JunaPurchase } from '@/types'

function Skeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-48 bg-surface-grey rounded-lg" />
      <div className="h-32 bg-surface-grey rounded-2xl" />
      <div className="h-64 bg-surface-grey rounded-2xl" />
    </div>
  )
}

export default function JunaPurchaseDetailPage() {
  const { purchaseId } = useParams<{ purchaseId: string }>()
  const router = useRouter()
  const { isAuthenticated, hydrated } = useAuthGuard(undefined, { redirect: false })

  const [purchase, setPurchase] = useState<JunaPurchase | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)

  function load() {
    setLoading(true)
    setNotFound(false)
    setLoadError(false)
    let current = true
    getJunaPurchase(purchaseId)
      .then(data => { if (current) setPurchase(data) })
      .catch(err => { if (current) { if (isNotFoundError(err)) setNotFound(true); else setLoadError(true) } })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    return load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchaseId, hydrated, isAuthenticated])

  if (hydrated && !isAuthenticated) return <AccountSignInPrompt title="Retrouvez vos pass Juna" message="Connectez-vous pour consulter vos pass, vos crédits restants et vos commandes." returnTo={`/profile/juna/${purchaseId}`} />
  if (!hydrated || !isAuthenticated || loading) return <Skeleton />

  if (loadError) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Impossible de charger ce pass. Vérifiez votre connexion.</p>
        <button onClick={load} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
      </div>
    )
  }

  if (notFound || !purchase) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Ce pass Le Juna est introuvable.</p>
        <Link href="/profile/juna" className="text-primary text-sm font-medium hover:underline">Retour à Mon Juna</Link>
      </div>
    )
  }

  const expired = new Date(purchase.expiresAt).getTime() <= Date.now()
  const exhausted = purchase.mealsRemaining <= 0
  const canOrder = !expired && !exhausted
  const progress = purchase.mealsTotal > 0 ? Math.round((purchase.mealsRemaining / purchase.mealsTotal) * 100) : 0

  const byProvider = new Map<string, { providerName: string; items: typeof purchase.checkout.itemsSnapshot }>()
  for (const item of purchase.checkout.itemsSnapshot) {
    if (!byProvider.has(item.providerId)) byProvider.set(item.providerId, { providerName: item.providerName, items: [] })
    byProvider.get(item.providerId)!.items.push(item)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 sm:py-10 flex flex-col gap-8">

      <div className="flex items-center gap-3">
        <button onClick={() => router.push('/profile/juna')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-grey transition-colors text-text-secondary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <h1 className="text-2xl font-semibold">{purchase.checkout.offerNameSnapshot ?? 'Le Juna'}</h1>
      </div>

      {/* Solde */}
      <div className="bg-white rounded-2xl border border-border p-5 flex flex-col gap-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-secondary">Plats restants</p>
          {(expired || exhausted) && (
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-surface-grey text-text-secondary">
              {expired ? 'Pass expiré' : 'Crédits épuisés'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2.5 rounded-full bg-surface-grey overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-lg font-bold text-primary flex-shrink-0">{purchase.mealsRemaining}/{purchase.mealsTotal}</span>
        </div>
        <p className="text-xs text-text-light">Expire le {formatDate(purchase.expiresAt)}</p>
      </div>

      {!canOrder && (
        <div className="bg-primary-surface rounded-xl px-4 py-3 text-sm text-text-primary">
          {expired
            ? 'Ce pass a expiré : vous ne pouvez plus commander avec. Achetez un nouveau pass pour continuer à profiter du Juna.'
            : 'Vous avez utilisé tous les plats de ce pass. Achetez un nouveau pass pour continuer à commander.'}
          <Link href="/juna" className="block mt-2 text-primary font-medium hover:underline">Voir les pass disponibles →</Link>
        </div>
      )}

      {/* Plats inclus */}
      <div className="flex flex-col gap-6">
        <h2 className="text-title-large font-semibold">Plats inclus</h2>
        {Array.from(byProvider.entries()).map(([providerId, group]) => (
          <div key={providerId} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-primary-surface flex items-center justify-center text-primary font-bold text-[10px] overflow-hidden flex-shrink-0">
                {getInitials(group.providerName)}
              </div>
              <p className="text-sm font-semibold text-text-primary">{group.providerName}</p>
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map(item => (
                <div key={item.mealId} className="flex items-center gap-3 bg-white rounded-xl border border-border p-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface-grey flex-shrink-0">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt={item.name} fill sizes="56px" className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-light">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
                    {!item.available && <p className="text-xs text-error mt-0.5">Indisponible pour le moment</p>}
                  </div>
                  {canOrder && item.available ? (
                    <Link href={`/profile/juna/${purchase.id}/order/${item.mealId}`}
                      className="flex-shrink-0 text-sm font-semibold text-white bg-primary px-3.5 py-2 rounded-lg hover:bg-primary-light transition-colors">
                      Commander
                    </Link>
                  ) : (
                    <span className="flex-shrink-0 text-xs text-text-light px-3 py-2">Indisponible</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { getJunaOffer } from '@/lib/api/juna'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SkeletonCard } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/store/auth'
import { formatPrice, getInitials, MEAL_TYPE_LABELS, mealDisplayPrice } from '@/lib/utils'
import type { JunaOffer } from '@/types'

export default function JunaOfferDetailClient() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const isProvider = user?.role === 'PROVIDER'

  const [offer, setOffer] = useState<JunaOffer | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let current = true
    getJunaOffer(id)
      .then(data => { if (current) setOffer(data) })
      .catch(() => { if (current) setNotFound(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [id])

  function handleBuy() {
    if (!isAuthenticated) {
      router.push(`/auth/login?redirect=${encodeURIComponent(`/juna/checkout?offerId=${id}`)}`)
    } else {
      router.push(`/juna/checkout?offerId=${id}`)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-10 flex flex-col gap-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (notFound || !offer) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
        <p className="text-text-secondary">Ce pass Le Juna n&apos;est plus disponible.</p>
        <a href="/juna" className="text-primary text-sm font-medium hover:underline">Voir les autres pass</a>
      </div>
    )
  }

  const totalMeals = offer.mealsIncluded + offer.bonusMeals
  const byProvider = new Map<string, { provider: JunaOffer['items'][number]['meal']['provider']; meals: JunaOffer['items'][number]['meal'][] }>()
  for (const item of offer.items) {
    const key = item.meal.provider.id
    if (!byProvider.has(key)) byProvider.set(key, { provider: item.meal.provider, meals: [] })
    byProvider.get(key)!.meals.push(item.meal)
  }
  const groups = Array.from(byProvider.values())

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 flex flex-col gap-10">

      {/* ── 1. En-tête ── */}
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            {offer.promoLabel && <Badge variant="default" className="bg-accent/10 text-accent mb-2">{offer.promoLabel}</Badge>}
            <h1 className="text-headline-large font-semibold">{offer.name}</h1>
          </div>
          <Badge variant={offer.isActive ? 'success' : 'grey'} className="flex-shrink-0">
            {offer.isActive ? 'Disponible' : 'Indisponible'}
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-surface-grey rounded-xl p-3 flex flex-col gap-0.5">
            <p className="text-[10px] font-bold text-text-light uppercase tracking-widest">Plats inclus</p>
            <p className="text-sm font-semibold text-text-primary">
              {totalMeals}{offer.bonusMeals > 0 && <span className="text-accent"> (dont {offer.bonusMeals} offert{offer.bonusMeals > 1 ? 's' : ''})</span>}
            </p>
          </div>
          <div className="bg-surface-grey rounded-xl p-3 flex flex-col gap-0.5">
            <p className="text-[10px] font-bold text-text-light uppercase tracking-widest">Repas</p>
            <p className="text-sm font-semibold text-text-primary">{MEAL_TYPE_LABELS[offer.mealType]}</p>
          </div>
          <div className="bg-surface-grey rounded-xl p-3 flex flex-col gap-0.5">
            <p className="text-[10px] font-bold text-text-light uppercase tracking-widest">Validité</p>
            <p className="text-sm font-semibold text-text-primary">{offer.validityDays} jours</p>
          </div>
        </div>

        <p className="text-body-medium text-text-secondary leading-relaxed">
          Achetez ce pass une seule fois, puis commandez vos plats quand vous voulez — un par un, chez le restaurant partenaire de votre choix parmi les {groups.length} ci-dessous. Chaque commande acceptée consomme un plat de votre solde. Le pass expire {offer.validityDays} jours après l&apos;achat, utilisé ou non.
        </p>
      </div>

      {/* ── 2. Plats inclus, par restaurant ── */}
      {groups.length > 0 && (
        <div className="flex flex-col gap-6">
          <h2 className="text-title-large font-semibold">
            Plats inclus
            <span className="ml-2 text-sm font-normal text-text-secondary">({offer.items.length})</span>
          </h2>
          {groups.map(({ provider, meals }) => (
            <div key={provider.id} className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-primary-surface flex items-center justify-center text-primary font-bold text-[10px] overflow-hidden flex-shrink-0">
                  {provider.logo ? <Image src={provider.logo} alt={provider.businessName} width={28} height={28} className="object-cover rounded-full" /> : getInitials(provider.businessName)}
                </div>
                <p className="text-sm font-semibold text-text-primary">{provider.businessName}</p>
              </div>
              <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                {meals.map(meal => (
                  <div key={meal.id} className="flex-shrink-0 w-36 flex flex-col gap-2">
                    <div className="relative h-24 rounded-xl overflow-hidden bg-surface-grey">
                      {meal.imageUrl ? (
                        <Image src={meal.imageUrl} alt={meal.name} fill sizes="144px" className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-text-light">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-medium text-text-primary line-clamp-2">{meal.name}</p>
                    {mealDisplayPrice(meal) && <p className="text-xs text-text-light">Valeur : {mealDisplayPrice(meal)}</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── 3. Prix & CTA ── */}
      <div className="bg-white rounded-2xl border border-border p-6 flex flex-col gap-4 shadow-sm">
        <div>
          <p className="text-xs text-text-light uppercase tracking-widest mb-2">Prix du pass</p>
          <span className="text-display-medium font-bold text-primary">{formatPrice(offer.price)}</span>
          <p className="text-sm text-text-secondary mt-1">pour {totalMeals} plats, {offer.validityDays} jours</p>
        </div>
        <Button variant="primary" size="lg" className="w-full" disabled={!offer.isActive || isProvider} onClick={handleBuy}>
          {offer.isActive ? 'Acheter mon pass' : 'Indisponible'}
        </Button>
        {isProvider ? (
          <p className="text-xs text-text-secondary text-center">
            Les comptes prestataires ne peuvent pas acheter de pass Le Juna.
          </p>
        ) : !offer.isActive && (
          <p className="text-xs text-text-secondary text-center">
            Ce pass n&apos;est pas disponible pour le moment.
          </p>
        )}
      </div>
    </div>
  )
}

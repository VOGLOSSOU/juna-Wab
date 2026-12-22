'use client'

import Link from 'next/link'
import Image from 'next/image'
import { formatPrice, getInitials, MEAL_TYPE_LABELS } from '@/lib/utils'
import type { JunaOffer } from '@/types'

interface JunaOfferCardProps {
  offer: JunaOffer
}

export function JunaOfferCard({ offer }: JunaOfferCardProps) {
  const totalMeals = offer.mealsIncluded + offer.bonusMeals
  const providers = Array.from(
    new Map(offer.items.map(item => [item.meal.provider.id, item.meal.provider])).values()
  )

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-[#e8ece6] bg-white shadow-[0_4px_18px_rgba(26,92,42,0.04)] transition-shadow hover:shadow-md">
      <Link href={`/juna/${offer.id}`} aria-label={`Voir le pass ${offer.name}`} className="flex h-full flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        <div className="relative shrink-0 aspect-[16/9] bg-primary flex items-center justify-center overflow-hidden">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
            <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
          </svg>
          {offer.promoLabel && (
            <span className="absolute left-3 top-3 rounded-lg bg-accent px-2.5 py-1.5 text-[10px] font-bold leading-tight text-white shadow-sm">
              {offer.promoLabel}
            </span>
          )}
          <span className="absolute right-3 top-3 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] font-bold leading-tight text-primary shadow-sm">
            {MEAL_TYPE_LABELS[offer.mealType]}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-3.5">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-text-primary">{offer.name}</h3>
          <p className="mt-1.5 text-sm text-text-secondary">
            {totalMeals} plat{totalMeals > 1 ? 's' : ''}{offer.bonusMeals > 0 && <span className="text-accent font-semibold"> (dont {offer.bonusMeals} offert{offer.bonusMeals > 1 ? 's' : ''})</span>} · {offer.validityDays} jours
          </p>
          {providers.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5">
              <div className="flex -space-x-2">
                {providers.slice(0, 4).map(p => (
                  <div key={p.id} className="w-6 h-6 rounded-full bg-primary-surface border-2 border-white flex items-center justify-center text-primary text-[9px] font-bold overflow-hidden">
                    {p.logo ? <Image src={p.logo} alt={p.businessName} width={24} height={24} className="object-cover" /> : getInitials(p.businessName)}
                  </div>
                ))}
              </div>
              <span className="text-[11px] text-text-secondary">
                {providers.length} restaurant{providers.length > 1 ? 's' : ''}
              </span>
            </div>
          )}
          <div className="mt-auto flex items-center justify-between gap-x-2 pt-3 border-t border-divider">
            <span className="whitespace-nowrap text-lg font-extrabold leading-tight text-accent tabular-nums">{formatPrice(offer.price)}</span>
            <span className="text-right text-[10px] leading-tight text-text-secondary">le pass</span>
          </div>
        </div>
      </Link>
    </article>
  )
}

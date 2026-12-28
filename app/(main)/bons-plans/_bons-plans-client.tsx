'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useCityStore } from '@/lib/store/city'
import { getBonPlanCatalogue } from '@/lib/api/bon-plan'
import { createRequestGuard } from '@/lib/utils/request-guard'
import { SkeletonCard } from '@/components/ui/skeleton'
import { formatPrice, getInitials, mealDisplayPrice } from '@/lib/utils'
import type { BonPlanCatalogueEntry } from '@/types'

export default function BonsPlansClient() {
  const { selectedCity } = useCityStore()
  const [items, setItems] = useState<BonPlanCatalogueEntry[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const guard = useRef(createRequestGuard())

  function load(targetPage: number, opts: { append?: boolean } = {}) {
    const version = guard.current.next()
    if (opts.append) setLoadingMore(true)
    else { setLoading(true); setError(false) }
    getBonPlanCatalogue({ cityId: selectedCity?.id, page: targetPage, limit: 20 })
      .then(res => {
        if (!guard.current.isCurrent(version)) return // réponse tardive (ville changée depuis)
        setItems(prev => (opts.append ? [...prev, ...res.items] : res.items))
        setTotalPages(res.totalPages)
        setPage(targetPage)
      })
      .catch(() => { if (guard.current.isCurrent(version)) setError(true) })
      .finally(() => { if (guard.current.isCurrent(version)) { setLoading(false); setLoadingMore(false) } })
  }

  // Changement de ville : repartir d'une page 1 propre, jamais mélanger les
  // résultats d'une autre ville pendant la pagination.
  useEffect(() => {
    load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity?.id])

  return (
    <div className="max-w-content mx-auto px-4 md:px-6 py-10 flex flex-col gap-10">
      <div className="flex flex-col gap-3 text-center lg:text-left items-center lg:items-start">
        <span className="inline-flex items-center gap-1.5 text-primary text-xs font-bold uppercase tracking-[0.18em]">
          <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
          Les Bons plans
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary leading-tight tracking-tight">
          Commandez un plat, sans pass ni abonnement
        </h1>
        <p className="text-text-secondary text-sm sm:text-base leading-relaxed max-w-md">
          Choisissez un plat chez le restaurant de votre choix, ajoutez une entrée, un dessert ou une boisson si vous voulez, et payez directement à la commande.
        </p>
      </div>

      {loading && (
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center gap-4 py-16 text-text-secondary text-center">
          <p className="text-sm">Impossible de charger Les Bons plans. Vérifiez votre connexion.</p>
          <button onClick={() => load(1)} className="text-primary text-sm font-medium hover:underline">Réessayer</button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="flex flex-col items-center gap-4 py-16 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-primary-surface flex items-center justify-center text-primary">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
          </div>
          <div>
            <p className="font-semibold text-text-primary">Aucun Bon plan disponible pour le moment</p>
            <p className="text-sm text-text-secondary mt-1">
              Revenez bientôt, ou continuez avec Le Juna ou nos abonnements repas en attendant.
            </p>
          </div>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map(entry => (
              <article key={entry.provider.id} className="flex flex-col overflow-hidden rounded-[18px] border border-[#e8ece6] bg-white shadow-[0_4px_18px_rgba(26,92,42,0.04)]">
                <div className="flex items-center gap-2.5 px-4 pt-4">
                  <div className="w-9 h-9 rounded-full bg-primary-surface flex items-center justify-center text-primary text-xs font-bold overflow-hidden flex-shrink-0">
                    {entry.provider.logo ? <Image src={entry.provider.logo} alt={entry.provider.businessName} width={36} height={36} className="object-cover" /> : getInitials(entry.provider.businessName)}
                  </div>
                  <h2 className="font-bold text-sm text-text-primary truncate">{entry.provider.businessName}</h2>
                </div>
                <div className="grid grid-cols-3 gap-2 p-4">
                  {entry.meals.map(meal => (
                    <Link key={meal.id} href={`/bons-plans/${meal.id}`} className="group flex flex-col gap-1">
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-surface-grey">
                        {meal.imageUrl ? (
                          <Image src={meal.imageUrl} alt={meal.name} fill className="object-cover transition-transform group-hover:scale-105" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-text-light">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-text-primary line-clamp-2 leading-tight">{meal.name}</p>
                      <p className="text-[11px] font-bold text-accent">{mealDisplayPrice(meal) ?? formatPrice(meal.price ?? 0)}</p>
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>

          {page < totalPages && (
            <button
              onClick={() => load(page + 1, { append: true })}
              disabled={loadingMore}
              className="self-center text-sm font-medium text-primary hover:underline disabled:opacity-50"
            >
              {loadingMore ? 'Chargement...' : 'Voir plus de restaurants'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

'use client'

import { serviceDaysLabel } from '@/lib/utils/service-days'

import { useEffect, useId, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { getSubscription } from '@/lib/api/subscriptions'
import { Button } from '@/components/ui/button'
import { FavoriteButton } from '@/components/ui/favorite-button'
import { useFavoritesStore } from '@/lib/store/favorites'
import { Badge } from '@/components/ui/badge'
import { StarRating } from '@/components/ui/star-rating'
import { SubscriptionCard } from '@/components/cards/subscription-card'
import { SkeletonCard } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/store/auth'
import { formatPrice, SUBSCRIPTION_TYPE_LABELS, SUBSCRIPTION_DURATION_LABELS, SUBSCRIPTION_CATEGORY_LABELS, SUBSCRIPTION_TYPE_DESCRIPTIONS, SUBSCRIPTION_DURATION_DESCRIPTIONS, SUBSCRIPTION_CATEGORY_DESCRIPTIONS, getInitials } from '@/lib/utils'
import { ProviderName } from '@/components/ui/provider-name'
import type { Subscription } from '@/types'

function InfoAccordion({ label, value, description, open, onToggle }: { label: string; value?: string; description: string; open: boolean; onToggle: () => void }) {
  const contentId = useId()
  return (
    <div className="bg-surface-grey rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={contentId}
        className="w-full flex items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex flex-col gap-1">
          <p className="text-[10px] font-bold text-text-light uppercase tracking-widest">{label}</p>
          {value && <p className="text-sm font-semibold text-text-primary">{value}</p>}
        </div>
        <svg
          aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
          className={`flex-shrink-0 text-text-light transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <p id={contentId} className="px-4 pb-4 text-xs text-text-secondary leading-relaxed whitespace-pre-wrap break-words">{description}</p>
      )}
    </div>
  )
}

export default function SubscriptionDetailClient() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const isProvider = user?.role === 'PROVIDER'
  const favoriteRevision = useFavoritesStore(state => state.revision)

  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentImage, setCurrentImage] = useState(0)
  const [openAccordion, setOpenAccordion] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    getSubscription(id)
      .then(data => { if (current) setSubscription(data) })
      .catch(() => { if (current) router.push('/not-found') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [id, router, user?.id, favoriteRevision])

  const handleSubscribe = () => {
    if (!isAuthenticated) {
      router.push(`/auth/login?redirect=/checkout?subscriptionId=${id}`)
    } else {
      router.push(`/checkout?subscriptionId=${id}`)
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

  if (!subscription) return null

  const {
    name, images, price, currency, type, duration, category,
    description, rating, reviewCount, provider, isActive,
    preparationHours,
    meals, deliveryZones, pickupPoints, providerSubscriptions,
  } = subscription

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 flex flex-col gap-10">

      {/* ── 1. Carousel images ── */}
      <div className="flex flex-col gap-3">
        <div className="relative h-72 md:h-96 rounded-2xl overflow-hidden bg-surface-grey">
          {images?.[currentImage] ? (
            <Image src={images[currentImage]} alt={name} fill sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-text-light">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
            </div>
          )}
          <div className="absolute right-3 top-3 z-10">
            <FavoriteButton subscription={subscription} />
          </div>
          {provider && (
            <Link
              href={`/providers/${provider.id}`}
              className="absolute bottom-3 right-3 flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full pl-1.5 pr-3 py-1.5 shadow-md hover:bg-white transition-colors max-w-[80%]"
            >
              <div className="w-7 h-7 rounded-full bg-primary-surface flex items-center justify-center text-primary font-bold text-[10px] overflow-hidden flex-shrink-0">
                {provider.logo ? (
                  <Image src={provider.logo} alt={provider.name} width={28} height={28} className="object-cover rounded-full" />
                ) : (
                  getInitials(provider.name)
                )}
              </div>
              <span className="min-w-0 flex-1 text-xs font-semibold text-text-primary leading-tight break-words">
                <ProviderName name={provider.name} isVerified={provider.isVerified} badgeSize={13} />
              </span>
            </Link>
          )}
        </div>
        {images && images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setCurrentImage(i)}
                className={`relative w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden border-2 transition-colors ${i === currentImage ? 'border-primary' : 'border-transparent'}`}
              >
                <Image src={img} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── 2. Infos principales ── */}
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-headline-large font-semibold">{name}</h1>
          <Badge variant={isActive ? 'success' : 'grey'} className="flex-shrink-0">
            {isActive ? 'Disponible' : 'Indisponible'}
          </Badge>
        </div>

        {rating !== undefined && reviewCount !== undefined && reviewCount > 0 && (
          <div className="flex items-center gap-2">
            <StarRating value={rating} size={18} readOnly />
            <span className="text-text-secondary text-sm">({reviewCount} avis)</span>
          </div>
        )}

        {description && (
          <p className="text-body-medium text-text-secondary leading-relaxed">{description}</p>
        )}

        {/* Détails repliables */}
        <div className="flex flex-col gap-2">
          {subscription.instructions?.trim() && (
            <InfoAccordion label="Instructions" description={subscription.instructions}
              open={openAccordion === 'instructions'}
              onToggle={() => setOpenAccordion((current) => current === 'instructions' ? null : 'instructions')}
            />
          )}
          <InfoAccordion
            label="Type" value={SUBSCRIPTION_TYPE_LABELS[type]} description={SUBSCRIPTION_TYPE_DESCRIPTIONS[type]}
            open={openAccordion === 'type'} onToggle={() => setOpenAccordion((o) => (o === 'type' ? null : 'type'))}
          />
          <InfoAccordion
            label="Durée" value={SUBSCRIPTION_DURATION_LABELS[duration]} description={SUBSCRIPTION_DURATION_DESCRIPTIONS[duration]}
            open={openAccordion === 'duration'} onToggle={() => setOpenAccordion((o) => (o === 'duration' ? null : 'duration'))}
          />
          {serviceDaysLabel(subscription.serviceDaysCount) && <InfoAccordion
            label="Jours de repas inclus" value={serviceDaysLabel(subscription.serviceDaysCount)!}
            description="Nombre de jours de repas compris dans cette formule, pendant sa durée de validité. Plusieurs repas peuvent être inclus dans une même journée."
            open={openAccordion === 'serviceDays'} onToggle={() => setOpenAccordion(o => o === 'serviceDays' ? null : 'serviceDays')}
          />}
          <InfoAccordion
            label="Catégorie" value={SUBSCRIPTION_CATEGORY_LABELS[category]} description={SUBSCRIPTION_CATEGORY_DESCRIPTIONS[category]}
            open={openAccordion === 'category'} onToggle={() => setOpenAccordion((o) => (o === 'category' ? null : 'category'))}
          />
        </div>
      </div>

      {/* ── 3. Repas inclus ── */}
      {meals && meals.length > 0 && (
        <div>
          <h2 className="text-title-large font-semibold mb-4">
            Repas inclus
            <span className="ml-2 text-sm font-normal text-text-secondary">({meals.length})</span>
          </h2>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
            {meals.map((meal) => (
              <Link
                key={meal.id}
                href={`/meals/${meal.id}`}
                className="flex-shrink-0 w-36 flex flex-col gap-2 hover:opacity-90 transition-opacity"
              >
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
                {meal.description && (
                  <p className="text-xs text-text-secondary line-clamp-2">{meal.description}</p>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── 4. Modes de réception ── */}
      {(provider?.acceptsDelivery || provider?.acceptsPickup) && (
        <div className="flex flex-col gap-4">
          <h2 className="text-title-large font-semibold">Modes de réception</h2>
          <div className="flex flex-col sm:flex-row gap-3">

            {/* Livraison à domicile */}
            {provider?.acceptsDelivery && (
              <div className="flex flex-col gap-3 bg-surface-grey rounded-xl p-4 flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
                      <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">Livraison à domicile</p>
                </div>
                {deliveryZones && deliveryZones.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-xs text-text-secondary">Zones couvertes :</p>
                    <div className="flex flex-col gap-1">
                      {deliveryZones.map((zone, i) => {
                        const isObj = typeof zone !== 'string'
                        const zoneName = isObj ? (zone as any).city : zone
                        const cost = isObj ? (zone as any).cost : null
                        return (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1.5 text-text-primary">
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary flex-shrink-0">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                              </svg>
                              {zoneName}
                            </span>
                            {cost !== null && (
                              <span className="text-primary font-semibold">~{Number(cost).toLocaleString('fr-FR')} XOF</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    <p className="text-xs text-text-light italic mt-0.5">Prix indicatifs — frais de livraison à régler directement avec le prestataire</p>
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary">Le prestataire livre directement chez vous.</p>
                )}
              </div>
            )}

            {/* Retrait sur place */}
            {provider?.acceptsPickup && (
              <div className="flex flex-col gap-3 bg-surface-grey rounded-xl p-4 flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                      <polyline points="9 22 9 12 15 12 15 22"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">Retrait sur place</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs text-text-secondary">Récupérez votre repas directement chez le prestataire :</p>
                  {(pickupPoints && pickupPoints.length > 0
                    ? pickupPoints
                    : provider?.businessAddress ? [provider.businessAddress] : []
                  ).map((point, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-xs text-text-primary font-medium">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0 mt-0.5 text-primary">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      {point}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ── 5. Prix & CTA ── */}
      <div className="bg-white rounded-2xl border border-border p-6 flex flex-col gap-4 shadow-sm">
        <div>
          <p className="text-xs text-text-light uppercase tracking-widest mb-2">Pour une valeur de</p>
          <span className="text-display-medium font-bold text-primary">{formatPrice(price, currency)}</span>
          <p className="text-sm text-text-secondary mt-1">{SUBSCRIPTION_DURATION_LABELS[duration]}</p>
        </div>
        {/* Délai de préparation */}
        {isActive && (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0 text-text-light">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            <span>
              {!preparationHours
                ? 'Premier repas disponible immédiatement'
                : preparationHours < 24
                  ? `Premier repas prêt dans ${preparationHours}h après activation`
                  : 'Premier repas disponible à partir du lendemain'
              }
            </span>
          </div>
        )}
        <Button variant="primary" size="lg" className="w-full" disabled={!isActive || isProvider} onClick={handleSubscribe}>
          {isActive ? "S'abonner" : 'Indisponible'}
        </Button>
        {isProvider ? (
          <p className="text-xs text-text-secondary text-center">
            Les comptes prestataires ne peuvent pas souscrire à des abonnements.
          </p>
        ) : !isActive && (
          <p className="text-xs text-text-secondary text-center">
            Cet abonnement n&apos;est pas disponible pour le moment.
          </p>
        )}
      </div>

      {/* ── 6. Autres abonnements du provider ── */}
      {providerSubscriptions && providerSubscriptions.length > 0 && (
        <div>
          <h2 className="text-title-large font-semibold mb-4">
            Découvrez les autres abonnements de {provider?.name}
          </h2>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
            {providerSubscriptions.map((sub) => (
              <div key={sub.id} className="flex-shrink-0 w-48 h-[268px]">
                <SubscriptionCard subscription={sub} variant="compact" showFavorite={false} />
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}

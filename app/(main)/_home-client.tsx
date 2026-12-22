'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Hero } from '@/components/layout/hero'
import { SubscriptionCard } from '@/components/cards/subscription-card'
import { ProviderCard } from '@/components/cards/provider-card'
import { JunaOfferCard } from '@/components/cards/juna-offer-card'
import { SkeletonCard } from '@/components/ui/skeleton'
import { Reveal } from '@/components/ui/reveal'
import { useCityStore } from '@/lib/store/city'
import { useAuthStore } from '@/lib/store/auth'
import { useFavoritesStore } from '@/lib/store/favorites'
import { getHome, getSubscriptions } from '@/lib/api/subscriptions'
import { getJunaOffers } from '@/lib/api/juna'
import type { HomeResponse, Subscription, JunaOffer } from '@/types'

const JUNA_STEPS = [
  { title: 'Vous achetez votre Juna', text: 'En une fois, en Mobile Money, dans l’application ou sur le site.' },
  { title: 'Vous voyez tout ce qu’il contient', text: 'Tous les plats inclus, avec leurs restaurants.' },
  { title: 'Vous commandez quand vous avez faim', text: 'Un plat inclus, chez le restaurant de votre choix, en livraison ou en retrait.' },
  { title: 'Vous montrez, vous confirmez', text: 'Vous présentez votre commande à la remise, puis vous confirmez la réception.' },
]

const WHY: { title: string; text: string; icon: React.ReactNode; href?: string; cta?: string }[] = [
  {
    title: 'Prestataires locaux vérifiés',
    text: 'Des cuisiniers, traiteurs et restaurants de votre ville. Repas faits maison, saveurs locales.',
    icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  },
  {
    title: 'Paiement Mobile Money',
    text: 'MTN MoMo, Moov Money ou Celtiis. Rapide, simple, sécurisé.',
    icon: <><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M12 18h.01M9 7h6M9 11h6" /></>,
  },
  {
    title: 'Livraison ou retrait',
    text: 'Selon ce que propose chaque restaurant. Vous choisissez au moment de commander.',
    icon: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>,
  },
  {
    title: 'Abonnements et formules sur mesure',
    text: 'Vous préférez un seul prestataire ? Abonnez-vous à ses repas, ou proposez-lui votre propre formule.',
    icon: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></>,
    href: '/explorer',
    cta: 'Explorer les abonnements',
  },
]

export default function HomeClient() {
  const { selectedCity, hasChosen } = useCityStore()
  const userId = useAuthStore(state => state.user?.id)
  const favoriteRevision = useFavoritesStore(state => state.revision)
  const [data, setData] = useState<HomeResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const [junaOffers, setJunaOffers] = useState<JunaOffer[]>([])
  const [junaLoading, setJunaLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState<Subscription[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const feedScope = useRef<string | null>(null)
  const searchScope = useRef<string | null>(null)
  const resultsRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!selectedCity) return
    const scope = `${selectedCity.id}:${userId ?? 'guest'}`
    if (feedScope.current !== scope) setLoading(true)
    feedScope.current = scope
    setError(false)
    let current = true
    getHome(selectedCity.id)
      .then(data => { if (current) setData(data) })
      .catch(() => { if (current) setError(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [selectedCity, userId, favoriteRevision])

  useEffect(() => {
    let current = true
    getJunaOffers()
      .then(data => { if (current) setJunaOffers(data) })
      .catch(() => { /* silencieux : section simplement masquée */ })
      .finally(() => { if (current) setJunaLoading(false) })
    return () => { current = false }
  }, [])

  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    if (!search.trim() || !selectedCity) { setSearchResults([]); return }
    const scope = `${selectedCity.id}:${userId ?? 'guest'}:${search}`
    if (searchScope.current !== scope) setSearchLoading(true)
    searchScope.current = scope
    searchTimeout.current = setTimeout(async () => {
      try {
        const res = await getSubscriptions({ search, cityId: selectedCity.id, limit: 20 })
        setSearchResults(res.items)
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
      } catch { /* silent */ } finally {
        setSearchLoading(false)
      }
    }, 350)
    return () => { if (searchTimeout.current) clearTimeout(searchTimeout.current) }
  }, [search, selectedCity, userId, favoriteRevision])

  return (
    <>

      <Hero searchValue={search} onSearchChange={setSearch} />

      <div className="max-w-content mx-auto px-6 py-10 flex flex-col gap-12">

        {/* Le Juna - pass repas multi-restaurants */}
        {!search.trim() && (junaLoading || junaOffers.length > 0) && (
          <section className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 text-primary text-xs font-bold uppercase tracking-[0.18em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
                  Le Juna
                </span>
                <h2 className="text-headline-large font-semibold text-text-primary">
                  Un pass, plusieurs restaurants : voici les derniers disponibles
                </h2>
              </div>
              <Link href="/juna" className="text-xs font-medium text-primary flex items-center gap-0.5 hover:gap-1.5 transition-all flex-shrink-0">
                Voir tout <span aria-hidden>→</span>
              </Link>
            </div>
            {junaLoading ? (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[min(72vw,260px)] h-72 sm:w-64"><SkeletonCard /></div>)}
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                {junaOffers.map((offer) => (
                  <div key={offer.id} className="flex-shrink-0 w-[min(72vw,260px)] sm:w-64">
                    <JunaOfferCard offer={offer} />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Résultats de recherche */}
        {search.trim() && (
          <section ref={resultsRef}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-headline-large font-semibold text-text-primary">
                Résultats pour <span className="text-primary">&ldquo;{search}&rdquo;</span>
              </h2>
              <button
                onClick={() => setSearch('')}
                className="text-xs font-medium text-text-secondary hover:text-text-primary flex items-center gap-1 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Effacer
              </button>
            </div>
            {searchLoading ? (
              <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : searchResults.length ? (
              <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {searchResults.map((sub) => <SubscriptionCard key={sub.id} subscription={sub} />)}
              </div>
            ) : (
              <p className="text-text-secondary text-sm py-8 text-center">
                Aucun résultat pour &ldquo;{search}&rdquo;.
              </p>
            )}
          </section>
        )}

        {error && (
          <div className="flex flex-col items-center gap-4 py-16 text-text-secondary">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M16.72 11.06A10.94 10.94 0 0119 12.55" />
              <path d="M5 12.55a10.94 10.94 0 015.17-2.39" />
              <path d="M10.71 5.05A16 16 0 0122.56 9" />
              <path d="M1.42 9a15.91 15.91 0 014.7-2.88" />
              <path d="M8.53 16.11a6 6 0 016.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
            <p className="text-sm">Erreur de connexion. Vérifiez votre réseau.</p>
            <button
              onClick={() => selectedCity && getHome(selectedCity.id).then(setData).catch(() => setError(true))}
              className="text-primary text-sm font-medium hover:underline"
            >
              Réessayer
            </button>
          </div>
        )}

        {hasChosen && !search.trim() && (
          <section className="flex flex-col gap-10">
            <h2 className="text-headline-large font-semibold text-text-primary">
              Abonnements{selectedCity ? ` à ${selectedCity.name}` : ''}
            </h2>

            {/* Les plus populaires */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-title-large font-semibold text-text-primary">Les plus populaires</h3>
                <Link href="/explorer" className="text-xs font-medium text-primary flex items-center gap-0.5 hover:gap-1.5 transition-all flex-shrink-0">
                  Voir tout <span aria-hidden>→</span>
                </Link>
              </div>
              {loading ? (
                <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                  {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[min(72vw,260px)] h-80 sm:w-64"><SkeletonCard /></div>)}
                </div>
              ) : data?.popular?.length ? (
                <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                  {data.popular.map((sub) => (
                    <div key={sub.id} className="flex-shrink-0 w-[min(72vw,260px)] sm:w-64">
                      <SubscriptionCard subscription={sub} variant="compact" />
                    </div>
                  ))}
                </div>
              ) : !loading && !error && (
                <p className="text-text-secondary text-sm py-4 text-center">
                  Aucun abonnement populaire pour l&apos;instant.
                </p>
              )}
            </div>

            {/* Les plus récents */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-title-large font-semibold text-text-primary">Les plus récents</h3>
                <Link href="/explorer?sort=recent" className="text-xs font-medium text-primary flex items-center gap-0.5 hover:gap-1.5 transition-all flex-shrink-0">
                  Voir tout <span aria-hidden>→</span>
                </Link>
              </div>
              {loading ? (
                <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                  {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[min(72vw,260px)] h-80 sm:w-64"><SkeletonCard /></div>)}
                </div>
              ) : data?.recent?.length ? (
                <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                  {data.recent.map((sub) => (
                    <div key={sub.id} className="flex-shrink-0 w-[min(72vw,260px)] sm:w-64">
                      <SubscriptionCard subscription={sub} variant="compact" />
                    </div>
                  ))}
                </div>
              ) : !loading && !error && (
                <p className="text-text-secondary text-sm py-4 text-center">
                  Aucune nouveauté pour l&apos;instant.
                </p>
              )}
            </div>
          </section>
        )}

        {/* Prestataires de la ville */}
        {hasChosen && !search.trim() && (loading || (data?.providers?.length ?? 0) > 0) && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-headline-large font-semibold text-text-primary">
                Prestataires{selectedCity ? ` à ${selectedCity.name}` : ''}
              </h2>
            </div>
            {loading ? (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex-shrink-0 w-36 h-44 bg-surface-grey rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 hide-scrollbar">
                {data!.providers.map((provider) => (
                  <ProviderCard key={provider.id} provider={provider} variant="card" />
                ))}
              </div>
            )}
          </section>
        )}

        {!hasChosen && (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="text-text-light"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
            <h2 className="text-headline-medium font-semibold text-text-primary">{"Où êtes-vous ?"}</h2>
            <p className="text-text-secondary text-body-medium max-w-sm">
              {"Choisissez votre ville pour découvrir les abonnements repas disponibles près de chez vous."}
            </p>
          </div>
        )}

        {/* Le Juna, comment ça marche */}
        <section className="relative overflow-hidden rounded-[28px] bg-primary-surface px-6 py-14 md:px-12 md:py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="mb-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Le Juna, comment ça marche
            </p>
            <h2 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-text-primary">
              Aussi simple que passer une commande.
            </h2>
          </Reveal>
          <ol className="relative mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <span aria-hidden className="absolute left-[12%] right-[12%] top-6 hidden border-t-2 border-dashed border-primary/25 lg:block" />
            {JUNA_STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal delay={i * 110} className="relative flex flex-col items-center text-center">
                  <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-base font-bold text-white shadow-[0_0_0_8px_#EEF5F0]">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-semibold text-text-primary">{step.title}</h3>
                  <p className="mt-2 max-w-[240px] text-sm leading-relaxed text-text-secondary">{step.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
          <Reveal className="mt-12 flex flex-col items-center gap-4 text-center">
            <Link href="/juna" className="group inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-white transition hover:bg-primary-light">
              Voir les pass Le Juna
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5" aria-hidden><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            </Link>
            <p className="max-w-lg text-sm leading-relaxed text-text-secondary">
              Vous préférez un seul prestataire ? Choisissez votre ville, puis un abonnement repas ou une formule sur mesure.{' '}
              <Link href="/explorer" className="font-semibold text-primary underline-offset-4 hover:underline">Explorer les abonnements</Link>
            </p>
          </Reveal>
        </section>

        {/* Pourquoi Juna Eats */}
        <section className="pb-4">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Pourquoi Juna Eats
            </p>
            <h2 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-text-primary">
              Bien manger, sans vous prendre la tête.
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:grid-rows-2">
            {/* Carte vedette : le Juna */}
            <Reveal className="lg:row-span-2">
              <article className="relative flex h-full flex-col overflow-hidden rounded-[24px] p-7 md:p-8 text-white bg-[radial-gradient(120%_90%_at_0%_0%,#2E7D40_0%,#1A5C2A_45%,#0F3D1A_100%)]">
                <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.035)_0_2px,transparent_2px_10px)]" />
                <div aria-hidden className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(244,82,30,0.5),transparent_65%)]" />
                <div className="relative flex h-full flex-col">
                  <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#D9ECD6]">Notre offre principale</span>
                  <h3 className="mt-6 text-2xl md:text-3xl font-bold leading-tight tracking-tight">Le Juna : un pass, plusieurs restaurants.</h3>
                  <ul className="mt-6 flex flex-col gap-3 text-sm text-white/85">
                    {['Payé une fois en Mobile Money', 'Le plat que vous voulez, chez le restaurant de votre choix', 'Aucun jour imposé tant que le pass est valide', 'Plat rendu si le restaurant refuse votre commande'].map(item => (
                      <li key={item} className="flex gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-white/15">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 4 4L19 6" /></svg>
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link href="/juna" className="group mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-primary transition hover:bg-primary-surface lg:mt-auto">
                    Voir les pass
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-x-0.5" aria-hidden><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                  </Link>
                </div>
              </article>
            </Reveal>
            {WHY.map((item, i) => (
              <Reveal key={item.title} delay={(i % 2) * 90}>
                <article className="group flex h-full flex-col gap-4 rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_14px_40px_-18px_rgba(26,92,42,0.35)]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-surface text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{item.icon}</svg>
                  </span>
                  <div>
                    <h3 className="font-semibold text-text-primary">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{item.text}</p>
                  </div>
                  {item.href && (
                    <Link href={item.href} className="mt-auto text-sm font-semibold text-primary underline-offset-4 hover:underline">{item.cta}</Link>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </section>

      </div>
    </>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Hero } from '@/components/layout/hero'
import { SubscriptionCard } from '@/components/cards/subscription-card'
import { ProviderCard } from '@/components/cards/provider-card'
import { SkeletonCard } from '@/components/ui/skeleton'
import { useCityStore } from '@/lib/store/city'
import { useAuthStore } from '@/lib/store/auth'
import { useFavoritesStore } from '@/lib/store/favorites'
import { getHome, getSubscriptions } from '@/lib/api/subscriptions'
import type { HomeResponse, Subscription } from '@/types'

export default function HomeClient() {
  const { selectedCity, hasChosen } = useCityStore()
  const userId = useAuthStore(state => state.user?.id)
  const favoriteRevision = useFavoritesStore(state => state.revision)
  const [data, setData] = useState<HomeResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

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
        {!search.trim() && (
          <section className="relative overflow-hidden rounded-xl border border-border bg-white px-6 py-12 sm:px-10 sm:py-16">
            <div className="absolute -left-24 -top-24 w-72 h-72 rounded-full bg-primary/5 blur-3xl" aria-hidden="true" />
            <div className="absolute -right-16 bottom-0 w-64 h-64 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />

            <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

              {/* Texte */}
              <div className="flex flex-col gap-5 text-center lg:text-left items-center lg:items-start">
                <span className="inline-flex items-center gap-1.5 text-primary text-xs font-bold uppercase tracking-[0.18em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
                  Nouveau chez Juna Eats
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-text-primary leading-[1.1] tracking-tight">
                  Un seul pass.<br />
                  <span className="text-primary">Tous les restos que vous aimez.</span>
                </h2>
                <p className="text-text-secondary text-base sm:text-lg leading-relaxed max-w-md">
                  Le Juna, c&apos;est votre pass repas prépayé : achetez vos plats en une fois,
                  puis commandez-les quand vous voulez, chez qui vous voulez parmi nos
                  restaurants partenaires. Aucun planning à respecter.
                </p>

                <div className="flex flex-col gap-3 w-full max-w-sm">
                  {[
                    { n: '01', text: 'Achetez votre pass en une fois, via Mobile Money' },
                    { n: '02', text: 'Choisissez un plat, chez le resto qui vous tente' },
                    { n: '03', text: 'Commandez autant de fois qu\u2019il vous reste de plats' },
                  ].map((step) => (
                    <div key={step.n} className="flex items-center gap-3 text-left">
                      <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-surface text-primary text-xs font-bold flex items-center justify-center">
                        {step.n}
                      </span>
                      <span className="text-sm text-text-secondary">{step.text}</span>
                    </div>
                  ))}
                </div>

                <Link
                  href="/juna"
                  className="inline-flex items-center gap-2 bg-primary text-white font-semibold text-sm px-6 py-3.5 rounded-xl hover:bg-primary-light transition-colors mt-1"
                >
                  Découvrir Le Juna
                  <span aria-hidden>→</span>
                </Link>
              </div>

              {/* Mockup du pass */}
              <div className="relative flex justify-center lg:justify-end" aria-hidden="true">
                <div className="relative w-full max-w-[300px] rounded-2xl bg-primary text-white shadow-lg overflow-hidden">
                  <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
                  <div className="relative flex items-center justify-between px-5 pt-5">
                    <div className="flex items-center gap-2">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
                        <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
                        <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
                      </svg>
                      <span className="font-bold text-sm tracking-wide">LE JUNA</span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/70">Pass actif</span>
                  </div>
                  <div className="relative flex items-center gap-1 px-5 my-5" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <span key={i} className="w-1 h-1 rounded-full bg-white/25 flex-shrink-0" />
                    ))}
                  </div>
                  <div className="relative px-5 flex items-end justify-between">
                    <div>
                      <p className="text-4xl font-extrabold leading-none">6<span className="text-lg font-semibold text-white/60">/8</span></p>
                      <p className="text-xs text-white/70 mt-1">plats restants</p>
                    </div>
                    <div className="flex -space-x-2">
                      {['A', 'K', 'M'].map((letter) => (
                        <span key={letter} className="w-8 h-8 rounded-full bg-white/15 border-2 border-primary flex items-center justify-center text-xs font-bold">
                          {letter}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="relative mt-5 px-5 py-3 bg-white/10 flex items-center justify-between text-xs">
                    <span className="text-white/80">3 restaurants au choix</span>
                    <span className="font-semibold">24 jours restants</span>
                  </div>
                </div>
              </div>

            </div>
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

        {/* Comment ça marche */}
        <section className="bg-primary-surface rounded-2xl px-8 py-12">
          <h2 className="text-2xl font-bold text-text-primary text-center mb-10">{"Comment ça marche ?"}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0 shadow-md">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
              </div>
              <div>
                <div className="text-xs font-bold text-primary uppercase tracking-widest mb-1">{"Étape 1"}</div>
                <h3 className="font-semibold text-text-primary mb-2">{"Choisissez votre ville"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Sélectionnez votre localisation pour découvrir les abonnements repas disponibles autour de vous."}</p>
              </div>
            </div>
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0 shadow-md">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </div>
              <div>
                <div className="text-xs font-bold text-primary uppercase tracking-widest mb-1">{"Étape 2"}</div>
                <h3 className="font-semibold text-text-primary mb-2">{"Choisissez votre formule"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Un abonnement qui vous livre régulièrement, ou un pass Le Juna à utiliser à votre rythme chez plusieurs restaurants. À vous de voir ce qui vous convient."}</p>
              </div>
            </div>
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0 shadow-md">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <div>
                <div className="text-xs font-bold text-primary uppercase tracking-widest mb-1">{"Étape 3"}</div>
                <h3 className="font-semibold text-text-primary mb-2">{"Mangez quand ça vous arrange"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Livraison à domicile ou retrait sur place, selon vos envies. Vous réglez via Mobile Money en quelques secondes."}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Pourquoi Juna Eats */}
        <section className="pb-4">
          <h2 className="text-2xl font-bold text-text-primary text-center mb-10">{"Pourquoi choisir Juna Eats ?"}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex flex-col gap-4 p-6 rounded-2xl border border-border bg-white hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary-surface flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A5C2A" strokeWidth="1.8">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">{"Prestataires locaux vérifiés"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Des cuisiniers et traiteurs certifiés de votre quartier. Repas faits maison, vrais ingrédients, saveurs locales."}</p>
              </div>
            </div>
            <div className="flex flex-col gap-4 p-6 rounded-2xl border border-border bg-white hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary-surface flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A5C2A" strokeWidth="1.8">
                  <rect x="5" y="2" width="14" height="20" rx="2"/>
                  <path d="M12 18h.01"/>
                  <path d="M9 7h6M9 11h6"/>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">{"Paiement Mobile Money"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Payez facilement avec MTN MoMo, Moov Money ou Celtiis. Rapide, simple, sécurisé."}</p>
              </div>
            </div>
            <div className="flex flex-col gap-4 p-6 rounded-2xl border border-border bg-white hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary-surface flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A5C2A" strokeWidth="1.8">
                  <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
                  <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">{"Le Juna : liberté totale"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Un pass, plusieurs restaurants, aucun planning imposé. Changez d'envie, changez de resto, sans rien perdre."}</p>
              </div>
            </div>
            <div className="flex flex-col gap-4 p-6 rounded-2xl border border-border bg-white hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary-surface flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A5C2A" strokeWidth="1.8">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary mb-1">{"Formules sur mesure"}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{"Proposez votre propre formule à un prestataire : plats, fréquence, durée. Il valide en quelques clics."}</p>
              </div>
            </div>
          </div>
        </section>

      </div>
    </>
  )
}

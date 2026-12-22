'use client'

import { useEffect, useState } from 'react'
import { JunaOfferCard } from '@/components/cards/juna-offer-card'
import { SkeletonCard } from '@/components/ui/skeleton'
import { getJunaOffers } from '@/lib/api/juna'
import type { JunaOffer } from '@/types'

const HOW_IT_WORKS = [
  {
    n: '01',
    title: 'Achetez votre pass',
    text: 'En une seule fois, via Mobile Money. Il vous donne droit à un nombre fixe de plats.',
    icon: <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z" />,
  },
  {
    n: '02',
    title: 'Choisissez où manger',
    text: 'Chez n\u2019importe quel restaurant partenaire de votre pass, selon l\u2019envie du moment.',
    icon: <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />,
  },
  {
    n: '03',
    title: 'Commandez quand vous voulez',
    text: 'Livraison ou retrait, sans planning imposé. Le compteur baisse d\u2019un plat à chaque commande.',
    icon: <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 10-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />,
  },
]

export default function JunaClient() {
  const [offers, setOffers] = useState<JunaOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let current = true
    setLoading(true)
    setError(false)
    getJunaOffers()
      .then(data => { if (current) setOffers(data) })
      .catch(() => { if (current) setError(true) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [])

  return (
    <div className="flex flex-col">

      {/* Masthead */}
      <section className="relative overflow-hidden bg-primary px-6 py-16 sm:px-10 sm:py-20">
        <div className="absolute -left-20 -top-20 w-72 h-72 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />
        <div className="absolute -right-10 bottom-0 w-80 h-80 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />

        <div className="relative max-w-content mx-auto flex flex-col items-center text-center gap-5">
          <span className="inline-flex items-center gap-1.5 bg-white/10 text-white text-xs font-bold uppercase tracking-[0.18em] px-3.5 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
            Le pass repas multi-restaurants
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-white leading-[1.1] tracking-tight max-w-2xl">
            Un seul pass.<br />Tous les restos que vous aimez.
          </h1>
          <p className="text-white/85 text-base sm:text-lg leading-relaxed max-w-xl">
            Achetez vos plats à l&apos;avance, puis commandez-les quand vous voulez,
            chez le restaurant de votre choix. Sans planning imposé, sans engagement.
          </p>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="bg-primary-surface px-6 py-12 sm:px-10">
        <div className="max-w-content mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8">
          {HOW_IT_WORKS.map((step) => (
            <div key={step.n} className="flex flex-col items-center text-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0 shadow-md">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">{step.icon}</svg>
              </div>
              <div className="text-xs font-bold text-primary uppercase tracking-widest">{`Étape ${step.n}`}</div>
              <h3 className="font-semibold text-text-primary">{step.title}</h3>
              <p className="text-sm text-text-secondary leading-relaxed max-w-xs">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Les pass disponibles */}
      <div className="max-w-content mx-auto px-6 py-14 w-full flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="text-primary text-xs font-bold uppercase tracking-[0.18em]">Les pass disponibles</span>
          <h2 className="text-2xl font-bold text-text-primary">Trouvez le pass qui vous ressemble</h2>
        </div>

        {loading && (
          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {!loading && error && (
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
            <p className="text-sm">Impossible de charger les pass Le Juna. Vérifiez votre connexion.</p>
            <button onClick={() => { setLoading(true); setError(false); getJunaOffers().then(setOffers).catch(() => setError(true)).finally(() => setLoading(false)) }} className="text-primary text-sm font-medium hover:underline">
              Réessayer
            </button>
          </div>
        )}

        {!loading && !error && offers.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-16 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-primary-surface flex items-center justify-center text-primary">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 10a2 2 0 002-2 2 2 0 00-2-2V4a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 00-2 2 2 2 0 002 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 002-2 2 2 0 00-2-2v-2z"/>
                <line x1="12" y1="4" x2="12" y2="20" strokeDasharray="2 2"/>
              </svg>
            </div>
            <div>
              <p className="font-semibold text-text-primary">Aucun pass disponible pour le moment</p>
              <p className="text-sm text-text-secondary mt-1">
                Nous préparons les premiers pass Le Juna avec nos restaurants partenaires. Revenez bientôt, ou continuez avec nos abonnements repas en attendant.
              </p>
            </div>
            <a href="/explorer" className="inline-flex items-center gap-2 bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-primary-light transition-colors">
              Voir les abonnements repas
            </a>
          </div>
        )}

        {!loading && !error && offers.length > 0 && (
          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {offers.map(offer => <JunaOfferCard key={offer.id} offer={offer} />)}
          </div>
        )}
      </div>
    </div>
  )
}

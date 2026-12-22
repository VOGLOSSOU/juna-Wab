'use client'

import { useEffect, useState } from 'react'
import { JunaOfferCard } from '@/components/cards/juna-offer-card'
import { JunaPassIllustration } from '@/components/cards/juna-pass-illustration'
import { SkeletonCard } from '@/components/ui/skeleton'
import { getJunaOffers } from '@/lib/api/juna'
import type { JunaOffer } from '@/types'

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
    <div className="max-w-content mx-auto px-4 md:px-6 py-10 flex flex-col gap-10">

      {/* Intro */}
      <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-16">
        <div className="flex-1 flex flex-col gap-3 text-center lg:text-left items-center lg:items-start">
          <span className="inline-flex items-center gap-1.5 text-primary text-xs font-bold uppercase tracking-[0.18em]">
            <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
            Le Juna
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary leading-tight tracking-tight">
            Les pass disponibles en ce moment
          </h1>
          <p className="text-text-secondary text-sm sm:text-base leading-relaxed max-w-md">
            Achetez votre pass repas prépayé en une fois, puis commandez-le quand vous voulez, chez le restaurant partenaire de votre choix.
          </p>
          <a
            href="https://discover.junaeats.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-primary text-sm font-semibold hover:underline"
          >
            En savoir plus sur Le Juna
            <span aria-hidden>→</span>
          </a>
        </div>
        <JunaPassIllustration />
      </div>

      {/* Les pass disponibles */}
      <div className="flex flex-col gap-6">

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

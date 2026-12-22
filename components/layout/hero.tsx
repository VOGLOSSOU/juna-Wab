'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useCityStore } from '@/lib/store/city'

const HERO_IMAGE = { src: '/plat-2.png', alt: 'Repas africain' }

interface HeroProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
}

export function Hero({ searchValue, onSearchChange }: HeroProps = {}) {
  const [internalSearch, setInternalSearch] = useState('')
  const router = useRouter()
  const { selectedCity } = useCityStore()

  const isControlled = onSearchChange !== undefined
  const search = isControlled ? (searchValue ?? '') : internalSearch
  const setSearch = isControlled ? onSearchChange : setInternalSearch

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isControlled) {
      if (search.trim()) router.push(`/explorer?search=${encodeURIComponent(search.trim())}`)
      else router.push('/explorer')
    }
  }

  function scrollToContent() {
    const section = document.getElementById('hero-section')
    if (section) {
      window.scrollTo({ top: section.offsetHeight, behavior: 'smooth' })
    }
  }

  return (
    <section id="hero-section" className="relative h-[600px] md:h-[680px] overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <Image
          src={HERO_IMAGE.src}
          alt={HERO_IMAGE.alt}
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
      </div>

      {/* Overlay dégradé — sombre en bas, semi-transparent en haut */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/75" />

      {/* Contenu centré */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center px-6 text-center gap-4 md:gap-6">

        {/* Badge ville */}
        {selectedCity && (
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            <span className="text-white/90 text-sm font-medium drop-shadow">{selectedCity.name}</span>
          </div>
        )}

        {/* Accroche */}
        <div className="flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-accent" />
          </span>
          <span className="text-white/90 text-xs font-bold uppercase tracking-[0.18em] drop-shadow">
            Manger, sans vous prendre la tête
          </span>
        </div>

        {/* Titre principal */}
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight tracking-tight drop-shadow-lg">
            Fini le <span className="text-accent">&ldquo;qu&apos;est-ce que<br className="hidden md:block" /> je mange aujourd&apos;hui ?&rdquo;</span>
          </h1>
          <p className="text-white/85 text-lg md:text-xl max-w-2xl leading-relaxed drop-shadow">
            Côté abonnement : votre repas livré, jour après jour.<br className="hidden md:block" />
            Côté Le Juna : un pass pour changer de resto dès que l&apos;envie vous prend.
          </p>
        </div>

        {/* Barre de recherche */}
        <form
          onSubmit={handleSearch}
          className="flex items-center w-full max-w-xl bg-white rounded-xl shadow-lg overflow-hidden border border-white/20 mt-2"
        >
          <div className="flex items-center px-4 flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un plat, un prestataire, un abonnement..."
              className="flex-1 h-14 text-text-primary text-sm bg-transparent outline-none placeholder:text-text-light"
            />
          </div>
          <button
            type="submit"
            className="h-14 px-5 bg-primary text-white hover:bg-primary-light transition-colors flex-shrink-0 flex items-center justify-center"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </button>
        </form>

        {/* Réassurance */}
        <div className="hidden sm:flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-white/80 text-sm font-medium drop-shadow">
          <span className="inline-flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12 4 4L19 6"/></svg>
            Prestataires vérifiés
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12 4 4L19 6"/></svg>
            Mobile Money
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12 4 4L19 6"/></svg>
            Livraison ou retrait
          </span>
        </div>

        {/* Lien app mobile */}
        <a
          href="https://play.google.com/store/apps/details?id=com.junaeats.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-white/90 text-sm font-medium hover:text-white transition-colors drop-shadow"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302L6.612 21.46l8.625-8.625zm3.183-3.183l2.83 1.624a1.001 1.001 0 0 1 0 1.736l-2.83 1.624L19.91 12l-2.328 2.328zM6.612 2.54l10.32 5.929-2.328 2.328-8.625-8.625z"/>
          </svg>
          Play Store
        </a>

      </div>

      {/* Flèche scroll vers le bas */}
      <button
        onClick={scrollToContent}
        aria-label="Voir le contenu"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 group"
      >
        <span className="text-white/50 text-xs font-medium tracking-wide group-hover:text-white/80 transition-colors">
          Découvrir
        </span>
        <div className="animate-bounce">
          <svg
            width="28" height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-white/60 group-hover:text-white transition-colors drop-shadow"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>
    </section>
  )
}

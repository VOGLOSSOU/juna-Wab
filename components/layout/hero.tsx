'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DiscoveryCarousel } from '@/components/cards/discovery-carousel'

interface HeroProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
}

export function Hero({ searchValue, onSearchChange }: HeroProps = {}) {
  const [internalSearch, setInternalSearch] = useState('')
  const router = useRouter()
  const controlled = onSearchChange !== undefined
  const search = controlled ? (searchValue ?? '') : internalSearch
  const setSearch = onSearchChange ?? setInternalSearch
  return (
    <section id="hero-section" className="bg-background px-5 pb-3 pt-7 sm:px-6 sm:pt-10">
      <h1 className="sr-only">Juna Eats : Le Juna et les Bons plans</h1>
      <DiscoveryCarousel />
      <form className="mx-auto mt-6 flex w-full max-w-[640px] overflow-hidden rounded-xl border border-border bg-white"
        onSubmit={event => { event.preventDefault(); if (!controlled) router.push(search.trim() ? `/explorer?search=${encodeURIComponent(search.trim())}` : '/explorer') }}>
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          placeholder="Rechercher un plat, un prestataire, un abonnement..." aria-label="Rechercher un plat, un prestataire, un abonnement"
          className="h-12 min-w-0 flex-1 bg-transparent px-4 text-sm text-text-primary outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
        <button type="submit" className="shrink-0 bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-light">Rechercher</button>
      </form>
    </section>
  )
}

'use client'

import { DiscoveryCarousel } from '@/components/cards/discovery-carousel'

export function Hero() {
  return (
    <section id="hero-section" className="bg-background px-5 pb-3 pt-7 sm:px-6 sm:pt-10 lg:px-8 lg:pt-8">
      <h1 className="sr-only">Juna Eats : Le Juna et les Bons plans</h1>
      <DiscoveryCarousel />
    </section>
  )
}

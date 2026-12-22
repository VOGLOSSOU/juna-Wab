import type { Metadata } from 'next'
import JunaClient from './_juna-client'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-jsonld'

export const metadata: Metadata = {
  title: 'Le Juna - un pass, tous les restos que vous aimez',
  description: 'Achetez votre pass Le Juna en une fois, puis commandez vos plats quand vous voulez, chez le restaurant partenaire de votre choix. Sans planning imposé.',
  keywords: 'le juna, pass repas, abonnement multi-restaurants, Juna Eats, Junaeats, repas prépayés, livraison repas, traiteur local',
  openGraph: {
    title: 'Le Juna - un pass, tous les restos que vous aimez - Juna Eats',
    description: 'Achetez votre pass Le Juna en une fois, puis commandez vos plats quand vous voulez, chez le restaurant de votre choix.',
    url: 'https://junaeats.com/juna',
    siteName: 'Juna Eats',
    locale: 'fr_FR',
    images: [{ url: '/juna-logo.png', width: 800, height: 400, alt: 'Juna Eats' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Le Juna - un pass, tous les restos que vous aimez - Juna Eats',
    description: 'Achetez votre pass Le Juna en une fois, puis commandez vos plats quand vous voulez, chez le restaurant de votre choix.',
    images: ['/juna-logo.png'],
  },
  alternates: { canonical: 'https://junaeats.com/juna' },
}

export default function JunaPage() {
  return (
    <>
      <BreadcrumbJsonLd items={[
        { name: 'Accueil', url: 'https://junaeats.com' },
        { name: 'Le Juna', url: 'https://junaeats.com/juna' },
      ]} />
      <JunaClient />
    </>
  )
}

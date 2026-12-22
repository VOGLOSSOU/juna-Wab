import type { Metadata } from 'next'
import JunaClient from './_juna-client'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-jsonld'

export const metadata: Metadata = {
  title: 'Le Juna — le pass repas multi-restaurants',
  description: 'Un seul pass, plusieurs restaurants. Achetez vos repas à l\'avance chez Juna Eats et commandez-les quand vous voulez, chez le prestataire de votre choix.',
  keywords: 'le juna, pass repas, abonnement multi-restaurants, Juna Eats, Junaeats, repas prépayés, livraison repas, traiteur local',
  openGraph: {
    title: 'Le Juna — le pass repas multi-restaurants - Juna Eats',
    description: 'Un seul pass, plusieurs restaurants. Achetez vos repas à l\'avance et commandez-les où vous voulez.',
    url: 'https://junaeats.com/juna',
    siteName: 'Juna Eats',
    locale: 'fr_FR',
    images: [{ url: '/juna-logo.png', width: 800, height: 400, alt: 'Juna Eats' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Le Juna — le pass repas multi-restaurants - Juna Eats',
    description: 'Un seul pass, plusieurs restaurants. Achetez vos repas à l\'avance et commandez-les où vous voulez.',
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

import type { Metadata } from 'next'
import JunaOfferDetailClient from './_juna-offer-client'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://juna-app.up.railway.app/api/v1'

async function getOffer(id: string) {
  try {
    const res = await fetch(`${API_URL}/juna/offers/${id}`, { next: { revalidate: 3600 } })
    const json = await res.json()
    return json.data ?? null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const offer = await getOffer(params.id)
  if (!offer) return {
    title: 'Pass Le Juna',
    description: 'Découvrez ce pass Le Juna sur Juna Eats : plusieurs restaurants, un seul pass.',
    openGraph: { images: [{ url: '/juna-logo.png', width: 800, height: 400, alt: 'Juna Eats' }] },
  }
  const ogTitle = `${offer.name} - Le Juna - Juna Eats`
  const description = `${offer.mealsIncluded + offer.bonusMeals} plats inclus, valable ${offer.validityDays} jours, chez plusieurs restaurants partenaires Juna Eats.`
  const url = `https://junaeats.com/juna/${params.id}`
  return {
    title: offer.name,
    description,
    keywords: `${offer.name}, le juna, pass repas, abonnement multi-restaurants, Juna Eats, Junaeats`,
    openGraph: { title: ogTitle, description, url, siteName: 'Juna Eats', locale: 'fr_FR', images: [{ url: '/juna-logo.png', width: 800, height: 400, alt: offer.name }], type: 'website' },
    twitter: { card: 'summary_large_image', title: ogTitle, description, images: ['/juna-logo.png'] },
    alternates: { canonical: url },
  }
}

export default function JunaOfferDetailPage() {
  return <JunaOfferDetailClient />
}

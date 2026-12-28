import { Suspense } from 'react'
import type { Metadata } from 'next'
import BonsPlansClient from './_bons-plans-client'
import { BreadcrumbJsonLd } from '@/components/seo/breadcrumb-jsonld'

export const metadata: Metadata = {
  title: 'Les Bons plans - commandez un plat sans engagement',
  description: 'Commandez un plat chez votre restaurant préféré, sans pass ni abonnement. Payez à la commande, en quelques clics.',
  alternates: { canonical: 'https://junaeats.com/bons-plans' },
}

export default function BonsPlansPage() {
  return (
    <>
      <BreadcrumbJsonLd items={[
        { name: 'Accueil', url: 'https://junaeats.com' },
        { name: 'Les Bons plans', url: 'https://junaeats.com/bons-plans' },
      ]} />
      <Suspense>
        <BonsPlansClient />
      </Suspense>
    </>
  )
}

import { Suspense } from 'react'
import { JunaCheckoutForm } from './_juna-checkout-client'

export default function JunaCheckoutPage() {
  return <Suspense fallback={<p className="p-8 text-center">Chargement...</p>}><JunaCheckoutForm /></Suspense>
}

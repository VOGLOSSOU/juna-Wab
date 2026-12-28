import { Suspense } from 'react'
import { BonPlanCheckoutForm } from './_bons-plans-checkout-client'

export default function BonPlanCheckoutPage() {
  return (
    <Suspense>
      <BonPlanCheckoutForm />
    </Suspense>
  )
}

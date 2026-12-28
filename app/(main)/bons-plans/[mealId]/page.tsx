import { Suspense } from 'react'
import BonPlanMealClient from './_bons-plans-meal-client'

export default function BonPlanMealPage() {
  return (
    <Suspense>
      <BonPlanMealClient />
    </Suspense>
  )
}

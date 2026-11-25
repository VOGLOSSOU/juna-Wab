'use client'

import { useId } from 'react'
import type { SubscriptionDuration } from '@/types'
import { SERVICE_DAYS_LIMIT, validServiceDaysInput } from '@/lib/utils/service-days'

export function SubscriptionServiceDaysField({ value, onChange, duration }: {
  value: string; onChange: (value: string) => void; duration: SubscriptionDuration
}) {
  const id = useId()
  const valid = validServiceDaysInput(value, duration)
  return <div className="space-y-2">
    <label htmlFor={id} className="block text-sm font-medium text-text-primary">Nombre de jours de repas inclus <span className="font-normal text-text-secondary">(facultatif)</span></label>
    <input id={id} type="number" min={1} max={SERVICE_DAYS_LIMIT[duration]} step={1} value={value}
      onChange={event => onChange(event.target.value)} aria-invalid={!valid} aria-describedby={`${id}-hint`}
      className="h-11 w-full rounded-lg border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
    <p id={`${id}-hint`} className={`text-xs ${valid ? 'text-text-secondary' : 'text-error'}`}>
      {valid ? `Nombre de jours où des repas sont fournis : de 1 à ${SERVICE_DAYS_LIMIT[duration]}. Laissez vide si non précisé. Ce nombre ne change pas la durée de validité.`
        : `Saisissez un entier entre 1 et ${SERVICE_DAYS_LIMIT[duration]}, ou laissez le champ vide.`}
    </p>
  </div>
}

import type { SubscriptionDuration } from '@/types'

export const SERVICE_DAYS_LIMIT: Record<SubscriptionDuration, number> = {
  DAY: 1, THREE_DAYS: 3, WEEK: 7, TWO_WEEKS: 14, MONTH: 30,
  WORK_WEEK: 5, WORK_WEEK_2: 10, WORK_MONTH: 20, WEEKEND: 2,
}

export function validServiceDaysInput(value: string, duration: SubscriptionDuration): boolean {
  if (!value.trim()) return true
  const count = Number(value)
  return Number.isInteger(count) && count >= 1 && count <= SERVICE_DAYS_LIMIT[duration]
}

export function serviceDaysLabel(count?: number | null): string | null {
  if (!Number.isInteger(count) || !count || count < 1 || count > 30) return null
  return `${count} jour${count > 1 ? 's' : ''} de repas inclus`
}

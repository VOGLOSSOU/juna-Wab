import type { BonPlanOrderLine } from '@/types'
import { formatPrice } from '@/lib/utils'

export function BonPlanOrderLines({ lines = [] }: { lines?: BonPlanOrderLine[] }) {
  return <>{lines.map(line => (
    <div key={line.id} className={`flex items-start justify-between gap-4 ${line.role === 'ADDON' ? 'pl-3' : ''}`}>
      <div className="min-w-0 text-sm">
        <p className="break-words">{line.role === 'ADDON' ? '+ ' : ''}{line.mealNameSnapshot}{line.quantity > 1 ? ` ×${line.quantity}` : ''}</p>
        {line.pricingLabelSnapshot && <p className="text-xs text-text-secondary">Option : {line.pricingLabelSnapshot}</p>}
        {line.includedItemsSnapshot?.length ? <p className="text-xs text-text-secondary">Inclus : {line.includedItemsSnapshot.map(i => `${i.label}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}</p> : null}
      </div>
      <span className="shrink-0 text-sm font-medium">{formatPrice(line.unitPrice * line.quantity)}</span>
    </div>
  ))}</>
}

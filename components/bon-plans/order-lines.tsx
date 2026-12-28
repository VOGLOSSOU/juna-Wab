import type { BonPlanOrderLine } from '@/types'
import { formatPrice } from '@/lib/utils'

type DisplayLine = Pick<BonPlanOrderLine, 'role' | 'mealNameSnapshot' | 'pricingLabelSnapshot' | 'quantity' | 'unitPrice' | 'includedItemsSnapshot'> & { id?: string }
export function BonPlanOrderLines({ lines = [] }: { lines?: DisplayLine[] }) {
  return <>{lines.map((line, index) => (
    <div key={line.id ?? `${index}:${line.role}`} className={`flex items-start justify-between gap-4 ${line.role === 'ADDON' ? 'pl-3' : ''}`}>
      <div className="min-w-0 text-sm">
        <p className="break-words">{line.role === 'ADDON' ? '+ ' : ''}{line.mealNameSnapshot}{line.quantity > 1 ? ` ×${line.quantity}` : ''}</p>
        {line.pricingLabelSnapshot && <p className="text-xs text-text-secondary">Option : {line.pricingLabelSnapshot}</p>}
        {line.includedItemsSnapshot?.length ? <p className="text-xs text-text-secondary">Inclus : {line.includedItemsSnapshot.map(i => `${i.label}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}</p> : null}
      </div>
      <span className="shrink-0 text-sm font-medium">{formatPrice(line.unitPrice * line.quantity)}</span>
    </div>
  ))}</>
}

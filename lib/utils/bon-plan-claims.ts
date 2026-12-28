import type { BonPlanTicket, BonPlanOrderStatus } from '@/types'

// Une réclamation résolue/clôturée ne doit jamais empêcher d'en ouvrir une
// nouvelle : seule une réclamation encore active bloque. Un ticket plus
// ancien mais actif compte quand même - le statut prime sur la date.
export const ACTIVE_BON_PLAN_TICKET_STATUSES = new Set(['OPEN', 'IN_PROGRESS', 'ESCALATED'])

export function isActiveBonPlanTicket(ticket: Pick<BonPlanTicket, 'status'>): boolean {
  return ACTIVE_BON_PLAN_TICKET_STATUSES.has(ticket.status)
}

export function findActiveBonPlanTicket<T extends Pick<BonPlanTicket, 'status'>>(tickets: T[]): T | null {
  return tickets.find(isActiveBonPlanTicket) ?? null
}

// Une commande déjà en remboursement (ouvert ou confirmé) a son propre
// suivi : ne jamais proposer une nouvelle réclamation par-dessus (contrat
// backend bon-plan-ticket.service.ts : REFUND_PENDING/REFUNDED refusés).
export function canReportNewBonPlanIssue(orderStatus: BonPlanOrderStatus, tickets: Pick<BonPlanTicket, 'status'>[]): boolean {
  return orderStatus !== 'REFUND_PENDING' && orderStatus !== 'REFUNDED' && findActiveBonPlanTicket(tickets) === null
}

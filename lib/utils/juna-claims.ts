import type { SupportTicket } from '@/lib/api/tickets'

// Une réclamation résolue/clôturée ne doit jamais empêcher d'en ouvrir une
// nouvelle : seule une réclamation encore active bloque. Un ticket plus
// ancien mais actif compte quand même - le statut prime sur la date.
export const ACTIVE_TICKET_STATUSES = new Set(['OPEN', 'IN_PROGRESS', 'ESCALATED'])

export function isActiveTicket(ticket: Pick<SupportTicket, 'status'>): boolean {
  return ACTIVE_TICKET_STATUSES.has(ticket.status)
}

export function findActiveTicket<T extends Pick<SupportTicket, 'status'>>(tickets: T[]): T | null {
  return tickets.find(isActiveTicket) ?? null
}

export function canReportNewIssue(orderStatus: string, tickets: Pick<SupportTicket, 'status'>[]): boolean {
  return orderStatus !== 'CANCELLED' && findActiveTicket(tickets) === null
}

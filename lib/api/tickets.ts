import { apiClient } from './client'
import type { ApiResponse } from '@/types'

export type TicketCategory = 'PAYMENT' | 'DELIVERY' | 'QUALITY' | 'TECHNICAL' | 'ACCOUNT' | 'OTHER'
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'ESCALATED'

export interface SupportTicket {
  id: string
  userId: string
  orderId: string | null
  category: TicketCategory
  subject: string
  description: string
  status: TicketStatus
  resolution: string | null
  resolutionNote: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
  order?: { id: string; orderNumber: string; mealNameSnapshot: string | null; status: string } | null
}

export interface CreateTicketPayload {
  orderId: string
  category: TicketCategory
  subject: string
  description: string
}

export async function createTicket(payload: CreateTicketPayload): Promise<SupportTicket> {
  const res = await apiClient.post<ApiResponse<SupportTicket>>('/tickets', payload)
  return res.data.data
}

export async function getMyTickets(params?: { orderId?: string; status?: TicketStatus }): Promise<{ items: SupportTicket[]; total: number }> {
  const res = await apiClient.get<ApiResponse<{ items: SupportTicket[]; total: number; page: number; limit: number }>>('/tickets/me', { params })
  return res.data.data
}

export async function getTicketById(id: string): Promise<SupportTicket> {
  const res = await apiClient.get<ApiResponse<SupportTicket>>(`/tickets/${encodeURIComponent(id)}`)
  return res.data.data
}

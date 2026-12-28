import { apiClient } from './client'
import type {
  ApiResponse,
  BonPlanCatalogue,
  BonPlanMealDetail,
  BonPlanCompositionInput,
  BonPlanPreviewInput,
  BonPlanPreview,
  BonPlanQuote,
  CreateBonPlanCheckoutPayload,
  BonPlanCheckoutResult,
  BonPlanOrder,
  BonPlanPayoutLot,
  BonPlanPayoutLotDetail,
  BonPlanTicket,
  BonPlanTicketCategory,
  BonPlanTicketStatus,
} from '@/types'

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// --- Catalogue public ---

export async function getBonPlanCatalogue(opts: { cityId?: string; page?: number; limit?: number } = {}): Promise<BonPlanCatalogue> {
  const res = await apiClient.get<ApiResponse<BonPlanCatalogue>>('/bons-plans', { params: opts })
  return res.data.data
}

export async function getBonPlanMeal(mealId: string): Promise<BonPlanMealDetail> {
  const res = await apiClient.get<ApiResponse<BonPlanMealDetail>>(`/bons-plans/${encodeURIComponent(mealId)}`)
  return res.data.data
}

// Public preview of item prices only: no address, personal data or payment.
export async function previewBonPlan(composition: BonPlanPreviewInput): Promise<BonPlanPreview> {
  const res = await apiClient.post<ApiResponse<BonPlanPreview>>('/bons-plans/preview', composition)
  return res.data.data
}

// --- Devis et paiement (client authentifié) ---

export async function quoteBonPlan(composition: BonPlanCompositionInput): Promise<BonPlanQuote> {
  const res = await apiClient.post<ApiResponse<BonPlanQuote>>('/bons-plans/quotes', composition)
  return res.data.data
}

export async function createBonPlanCheckout(payload: CreateBonPlanCheckoutPayload): Promise<BonPlanCheckoutResult> {
  const res = await apiClient.post<ApiResponse<BonPlanCheckoutResult>>('/bons-plans/checkouts', payload, { timeout: 90000 })
  return res.data.data
}

export async function getBonPlanCheckoutStatus(checkoutId: string): Promise<BonPlanCheckoutResult> {
  const res = await apiClient.get<ApiResponse<BonPlanCheckoutResult>>(
    `/bons-plans/checkouts/${encodeURIComponent(checkoutId)}/status`, { timeout: 45000 }
  )
  return res.data.data
}

export async function getMyBonPlanOrders(): Promise<BonPlanOrder[]> {
  const res = await apiClient.get<ApiResponse<BonPlanOrder[]>>('/bons-plans/orders/me')
  return res.data.data
}

export async function getBonPlanOrder(id: string): Promise<BonPlanOrder> {
  const res = await apiClient.get<ApiResponse<BonPlanOrder>>(`/bons-plans/orders/${encodeURIComponent(id)}`)
  return res.data.data
}

// Action du client propriétaire uniquement - le restaurant ne peut jamais
// confirmer la réception à sa place.
export async function confirmBonPlanOrderReceived(id: string): Promise<BonPlanOrder> {
  const res = await apiClient.post<ApiResponse<BonPlanOrder>>(`/bons-plans/orders/${encodeURIComponent(id)}/confirm-received`)
  return res.data.data
}

export interface CreateBonPlanTicketPayload {
  category: BonPlanTicketCategory
  subject: string
  description: string
}

export async function createBonPlanTicket(orderId: string, payload: CreateBonPlanTicketPayload): Promise<BonPlanTicket> {
  const res = await apiClient.post<ApiResponse<BonPlanTicket>>(`/bons-plans/orders/${encodeURIComponent(orderId)}/tickets`, payload)
  return res.data.data
}

export async function getMyBonPlanTickets(params?: { orderId?: string; status?: BonPlanTicketStatus }): Promise<PaginatedResult<BonPlanTicket>> {
  const res = await apiClient.get<ApiResponse<PaginatedResult<BonPlanTicket>>>('/bons-plans/tickets/me', { params })
  return res.data.data
}

export async function getBonPlanTicketById(id: string): Promise<BonPlanTicket> {
  const res = await apiClient.get<ApiResponse<BonPlanTicket>>(`/bons-plans/tickets/${encodeURIComponent(id)}`)
  return res.data.data
}

// --- Côté restaurant ---

export async function getProviderBonPlanOrders(): Promise<BonPlanOrder[]> {
  const res = await apiClient.get<ApiResponse<BonPlanOrder[]>>('/bons-plans/orders/provider/me')
  return res.data.data
}

export async function acceptBonPlanOrder(id: string): Promise<BonPlanOrder> {
  const res = await apiClient.post<ApiResponse<BonPlanOrder>>(`/bons-plans/orders/${encodeURIComponent(id)}/accept`)
  return res.data.data
}

export async function refuseBonPlanOrder(id: string, reason?: string): Promise<BonPlanOrder> {
  const res = await apiClient.post<ApiResponse<BonPlanOrder>>(`/bons-plans/orders/${encodeURIComponent(id)}/refuse`, reason ? { reason } : {})
  return res.data.data
}

export async function getMyBonPlanPayoutLots(page = 1, limit = 20): Promise<PaginatedResult<BonPlanPayoutLot>> {
  const res = await apiClient.get<ApiResponse<PaginatedResult<BonPlanPayoutLot>>>('/bons-plans/payout-lots/me', { params: { page, limit } })
  return res.data.data
}

export async function getMyBonPlanPayoutLot(id: string): Promise<BonPlanPayoutLotDetail> {
  const res = await apiClient.get<ApiResponse<BonPlanPayoutLotDetail>>(`/bons-plans/payout-lots/me/${encodeURIComponent(id)}`)
  return res.data.data
}

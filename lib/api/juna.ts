import { apiClient } from './client'
import type { ApiResponse, JunaOffer, JunaPurchase, JunaOrder, JunaCheckoutResult, DeliveryMethod } from '@/types'
import type { MobileMoneyProvider } from '@/lib/utils/payment'

export async function getJunaOffers(): Promise<JunaOffer[]> {
  const res = await apiClient.get<ApiResponse<JunaOffer[]>>('/juna/offers')
  return res.data.data
}

export async function getJunaOffer(id: string): Promise<JunaOffer> {
  const res = await apiClient.get<ApiResponse<JunaOffer>>(`/juna/offers/${encodeURIComponent(id)}`)
  return res.data.data
}

export interface PurchaseJunaOfferPayload {
  clientRequestId: string
  phoneNumber: string
  provider: MobileMoneyProvider
}

export async function purchaseJunaOffer(offerId: string, payload: PurchaseJunaOfferPayload): Promise<JunaCheckoutResult> {
  const res = await apiClient.post<ApiResponse<JunaCheckoutResult>>(
    `/juna/offers/${encodeURIComponent(offerId)}/purchase`, payload, { timeout: 90000 }
  )
  return res.data.data
}

export async function getJunaCheckoutStatus(checkoutId: string): Promise<JunaCheckoutResult> {
  const res = await apiClient.get<ApiResponse<JunaCheckoutResult>>(
    `/juna/checkouts/${encodeURIComponent(checkoutId)}/status`, { timeout: 45000 }
  )
  return res.data.data
}

export async function getMyJunaPurchases(): Promise<JunaPurchase[]> {
  const res = await apiClient.get<ApiResponse<JunaPurchase[]>>('/juna/purchases/me')
  return res.data.data
}

export async function getJunaPurchase(id: string): Promise<JunaPurchase> {
  const res = await apiClient.get<ApiResponse<JunaPurchase>>(`/juna/purchases/${encodeURIComponent(id)}`)
  return res.data.data
}

export interface CreateJunaOrderPayload {
  clientRequestId: string
  junaPurchaseId: string
  mealId: string
  quantity?: number
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
}

export async function createJunaOrder(payload: CreateJunaOrderPayload): Promise<JunaOrder> {
  const res = await apiClient.post<ApiResponse<JunaOrder>>('/juna/orders', payload)
  return res.data.data
}

export async function getMyJunaOrders(): Promise<JunaOrder[]> {
  const res = await apiClient.get<ApiResponse<JunaOrder[]>>('/juna/orders/me')
  return res.data.data
}

export async function getJunaOrder(id: string): Promise<JunaOrder> {
  const res = await apiClient.get<ApiResponse<JunaOrder>>(`/juna/orders/${encodeURIComponent(id)}`)
  return res.data.data
}

export async function confirmJunaOrderReceived(id: string): Promise<JunaOrder> {
  const res = await apiClient.post<ApiResponse<JunaOrder>>(`/juna/orders/${encodeURIComponent(id)}/confirm-received`)
  return res.data.data
}

// --- Côté restaurant ---

export async function getProviderJunaOrders(): Promise<JunaOrder[]> {
  const res = await apiClient.get<ApiResponse<JunaOrder[]>>('/juna/orders/provider/me')
  return res.data.data
}

export async function acceptJunaOrder(id: string): Promise<JunaOrder> {
  const res = await apiClient.put<ApiResponse<JunaOrder>>(`/juna/orders/${encodeURIComponent(id)}/accept`)
  return res.data.data
}

export async function refuseJunaOrder(id: string, reason?: string): Promise<JunaOrder> {
  const res = await apiClient.put<ApiResponse<JunaOrder>>(`/juna/orders/${encodeURIComponent(id)}/refuse`, reason ? { reason } : {})
  return res.data.data
}

export interface JunaPayoutLotOrder {
  id: string
  payoutId: string
  orderId: string
  amount: number
}

export interface JunaPayoutLot {
  id: string
  providerId: string
  amount: number
  status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'
  mode: 'AUTOMATIC' | 'MANUAL' | 'TRIGGERED'
  reference: string | null
  manualReference: string | null
  manualNote: string | null
  needsReview: boolean
  reviewReason: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
  payoutOrders: JunaPayoutLotOrder[]
}

export interface JunaPayoutLotDetail extends JunaPayoutLot {
  payoutOrders: Array<JunaPayoutLotOrder & { order: JunaOrder }>
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export async function getMyJunaPayoutLots(page = 1, limit = 20): Promise<PaginatedResult<JunaPayoutLot>> {
  const res = await apiClient.get<ApiResponse<PaginatedResult<JunaPayoutLot>>>('/juna/payout-lots/me', { params: { page, limit } })
  return res.data.data
}

export async function getMyJunaPayoutLot(id: string): Promise<JunaPayoutLotDetail> {
  const res = await apiClient.get<ApiResponse<JunaPayoutLotDetail>>(`/juna/payout-lots/me/${encodeURIComponent(id)}`)
  return res.data.data
}

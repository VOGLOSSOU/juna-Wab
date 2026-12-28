// ============================================================
// ENUMS
// ============================================================

export type SubscriptionType =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACK'
  | 'BREAKFAST_LUNCH'
  | 'BREAKFAST_DINNER'
  | 'LUNCH_DINNER'
  | 'FULL_DAY'
  | 'CUSTOM'

export type SubscriptionDuration =
  | 'DAY'
  | 'THREE_DAYS'
  | 'WORK_WEEK'
  | 'WEEK'
  | 'TWO_WEEKS'
  | 'WORK_WEEK_2'
  | 'WORK_MONTH'
  | 'MONTH'
  | 'WEEKEND'

export type SubscriptionCategory =
  | 'AFRICAN'
  | 'VEGETARIAN'
  | 'HALAL'
  | 'ASIAN'
  | 'VEGAN'
  | 'EUROPEAN'
  | 'FAST_FOOD'
  | 'HEALTHY'
  | 'AMERICAN'
  | 'FUSION'
  | 'OTHER'

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'ACCEPTED'
  | 'COMPLETED'
  | 'CANCELLED'

export type PaymentMethod =
  | 'MOBILE_MONEY_WAVE'
  | 'MOBILE_MONEY_MTN'
  | 'MOBILE_MONEY_MOOV'
  | 'MOBILE_MONEY_ORANGE'
  | 'MOBILE_MONEY_CELTIIS'
  | 'CARD'

export type DeliveryMethod = 'DELIVERY' | 'PICKUP'

export type SortOption = 'popular' | 'recent' | 'rating' | 'price_asc' | 'price_desc'

export type UserRole = 'USER' | 'PROVIDER' | 'ADMIN'

// ANYTIME ("À tout moment") existe uniquement pour Les Bons plans - un plat
// valable à n'importe quel moment du repas, indépendant de MealCategory.
export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK' | 'ANYTIME'
export type MealPriceType = 'FIXED' | 'MULTIPLE' | 'RANGE'
// Nullable : un plat non classé reste vendable ailleurs (abonnements, Le
// Juna), juste invisible aux Bons plans.
export type MealCategory = 'STARTER' | 'MAIN_COURSE' | 'DESSERT' | 'DRINK'

export interface MealPricing {
  id?: string
  label: string
  price: number
}

// ============================================================
// ENTITIES
// ============================================================

export interface Country {
  id: string
  code: string
  translations: { en: string; fr: string }
  flag?: string
  isActive?: boolean
}

export interface City {
  id: string
  name: string
  countryId?: string
  country?: Country
}

export interface Landmark {
  id: string
  name: string
  address?: string
  cityId: string
}

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  avatarUrl?: string
  role: UserRole
  cityId?: string
  city?: City
  isVerified?: boolean
  isActive?: boolean
  isProfileComplete?: boolean
  profile?: {
    avatar?: string | null
    address?: string
    city?: City | null
    preferences?: {
      dietaryRestrictions?: string[]
      favoriteCategories?: string[]
      notifications?: { email: boolean; push: boolean; sms: boolean }
    }
  }
  createdAt: string
}

// Provider as returned by public endpoints (in subscription listings, home feed, etc.)
export interface ProviderSummary {
  id: string
  name: string
  logo?: string
  isVerified: boolean
  description?: string | null
  rating?: number
  reviewCount?: number
  city?: string | { id: string; name: string }
  subscriptionCount?: number
  acceptsDelivery?: boolean
  acceptsPickup?: boolean
  businessAddress?: string
}

// Full provider profile (dashboard / GET /providers/me)
export interface Provider {
  id: string
  businessName: string
  description?: string | null
  logo?: string
  businessAddress?: string
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  isVerified?: boolean
  acceptsDelivery?: boolean
  acceptsPickup?: boolean
  deliveryZones?: { city: string; country: string; cost: number }[]
  rating?: number
  totalReviews?: number
  phone?: string | null
  payoutPhoneNumber?: string | null
  payoutNetwork?: 'MTN' | 'MOOV' | null
  cityId?: string
  city?: City
  landmarks?: { landmark: Landmark }[]
  subscriptions?: Subscription[]
  userId?: string
}

export interface MealIncludedItem {
  label: string
  quantity?: number
}

export interface Meal {
  id: string
  name: string
  description?: string
  imageUrl?: string | null
  price?: number
  priceType?: MealPriceType
  priceMin?: number | null
  priceMax?: number | null
  priceGuideline?: string | null
  pricings?: MealPricing[]
  mealType?: MealType
  category?: MealCategory | null
  isActive?: boolean
  includedItems?: MealIncludedItem[] | null
  providerId?: string
  provider?: { id: string; businessName: string; logo?: string | null; isVerified?: boolean; acceptsDelivery?: boolean; acceptsPickup?: boolean }
  subscriptions?: { id: string; name: string }[]
  createdAt?: string
}

export interface Subscription {
  isFavorite?: boolean
  isAvailable?: boolean
  favoriteAccountId?: string | null
  favoriteRevision?: number
  serviceDaysCount?: number | null
  instructions?: string | null
  id: string
  name: string
  description?: string
  price: number
  providerPrice?: number
  currency?: string
  type: SubscriptionType
  duration: SubscriptionDuration
  category: SubscriptionCategory
  images?: string[]
  imageUrl?: string
  isActive: boolean
  isPublic?: boolean
  isImmediate?: boolean
  preparationHours?: number
  rating?: number
  reviewCount?: number
  totalReviews?: number
  mealCount?: number
  subscriberCount?: number
  providerId?: string
  provider?: ProviderSummary
  meals?: Meal[]
  deliveryZones?: string[]
  pickupPoints?: string[]
  providerSubscriptions?: Subscription[]
  createdAt?: string
}

export type ProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface ProposalMealItem {
  id: string
  mealId: string
  mealPricingLabel?: string | null
  quantity: number
  meal: {
    id: string
    name: string
    imageUrl?: string | null
    mealType: MealType
    priceType: MealPriceType
    price?: number
    isActive: boolean
  }
}

export interface SubscriptionProposal {
  id: string
  userId: string
  providerId: string
  type: SubscriptionType
  category: SubscriptionCategory
  duration: SubscriptionDuration
  message?: string | null
  status: ProposalStatus
  rejectionReason?: string | null
  resultingSubscriptionId?: string | null
  respondedAt?: string | null
  createdAt: string
  updatedAt?: string
  user?: { id: string; name: string; email: string }
  provider?: { id: string; businessName: string; logo?: string | null }
  resultingSubscription?: Subscription | null
  meals: ProposalMealItem[]
}

export interface CreateProposalForm {
  providerId: string
  type: SubscriptionType
  category: SubscriptionCategory
  duration: SubscriptionDuration
  message?: string
  meals: { mealId: string; quantity: number; mealPricingLabel?: string }[]
}

export interface ApproveProposalForm {
  serviceDaysCount?: number | null
  instructions?: string | null
  name: string
  description: string
  providerPrice: number
  imageUrl: string
  preparationHours?: number
  isImmediate?: boolean
  type?: SubscriptionType
  category?: SubscriptionCategory
  duration?: SubscriptionDuration
  meals?: { mealId: string; quantity: number }[]
}

export interface Order {
  id: string
  orderNumber?: string
  subscriptionId?: string
  subscription?: {
    serviceDaysCount?: number | null
    instructions?: string | null
    id: string
    name: string
    price?: number
    providerPrice?: number
    provider?: { id: string; businessName?: string; name?: string }
  }
  userId?: string
  user?: Pick<User, 'id' | 'name' | 'email' | 'phone'>
  status: OrderStatus
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
  landmarkId?: string
  landmark?: Landmark
  notes?: string
  paymentMethod?: PaymentMethod
  payment?: { id: string; status: import('@/lib/api/payments').PaymentState; method?: string; amount?: number } | null
  amount?: number
  totalAmount?: number
  deliveryCost?: number
  currency?: string
  qrCode?: string
  scheduledFor?: string
  completedAt?: string | null
  createdAt: string
  updatedAt?: string
}

export interface Review {
  id: string
  orderId?: string
  subscriptionId?: string
  userId?: string
  user?: { name: string; avatar?: string | null }
  rating: number
  comment?: string | null
  createdAt: string
}

export interface ActiveSubscription {
  id: string
  userId: string
  orderId: string
  subscriptionId: string
  startedAt: string
  endsAt: string
  duration: SubscriptionDuration
  subscription: {
    serviceDaysCount?: number | null
    instructions?: string | null
    id: string
    name: string
    category: SubscriptionCategory
    type: SubscriptionType
    price?: number
    providerPrice?: number
    provider: {
      id: string
      businessName: string
    }
  }
  user?: Pick<User, 'id' | 'name' | 'email' | 'phone'>
  order?: {
    id: string
    orderNumber: string
    scheduledFor: string
    deliveryMethod: DeliveryMethod
    deliveryAddress?: string
    deliveryCity?: string
  }
}

export interface Notification {
  id: string
  userId?: string
  title: string
  body: string
  isRead: boolean
  link?: string
  createdAt: string
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T> {
  success: boolean
  message: string | string[]
  data: T
  error?: { code: string }
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  hasMore: boolean
  totalPages?: number
}

export type ProviderPayoutStatus = 'MANUAL' | 'PROCESSING' | 'SUCCESS' | 'NEEDS_REVIEW'

export interface ProviderPayoutItem {
  orderId: string
  orderNumber: string
  subscriptionName: string
  clientName: string
  clientAmount: number
  providerAmount: number
  activatedAt: string | null
  payout: {
    automatic: boolean
    status: ProviderPayoutStatus
    label: string
    paidAt: string | null
  }
}

export interface ProviderPayoutsResponse {
  items: ProviderPayoutItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface HomeResponse {
  popular: Subscription[]
  recent: Subscription[]
  providers: ProviderSummary[]
}

export interface PublicProviderProfile {
  id: string
  businessName: string
  description?: string | null
  logo?: string | null
  businessAddress?: string | null
  rating?: number
  reviewCount?: number
  acceptsDelivery?: boolean
  acceptsPickup?: boolean
  deliveryZones?: ({ city: string; country?: string; cost?: number } | string)[]
  memberSince?: string
  isVerified?: boolean
  city?: {
    id: string
    name: string
    country?: { id: string; code: string; translations?: { fr?: string; en?: string } }
  }
  pickupPoints?: { id: string; name: string }[]
  subscriptions?: Subscription[]
  meals?: Meal[]
}

// ============================================================
// FORM TYPES
// ============================================================

export interface LoginForm {
  email: string
  password: string
}

export interface RegisterForm {
  name: string
  email: string
  phone: string
  password: string
}

export interface ProviderRegisterForm {
  businessName: string
  description?: string
  businessAddress: string
  logo: string
  cityId: string
  acceptsDelivery: boolean
  acceptsPickup: boolean
  deliveryZones?: { city: string; country: string; cost: number }[]
  landmarkIds?: string[]
  documentUrl?: string
}

export interface CreateOrderForm {
  subscriptionId: string
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
  startAsap?: boolean
  requestedStartDate?: string
  notes?: string
  paymentMethod?: PaymentMethod
}

export interface SubscriptionForm {
  name: string
  description: string
  price: number
  type: SubscriptionType
  duration: SubscriptionDuration
  category: SubscriptionCategory
  imageUrl: string
  mealIds: string[]
  isPublic?: boolean
  isImmediate?: boolean
  preparationHours?: number
}

// ============================================================
// LE JUNA
// ============================================================

export interface JunaOfferMeal {
  id: string
  name: string
  description?: string
  price?: number
  priceType?: MealPriceType
  imageUrl?: string | null
  mealType: MealType
  isActive: boolean
  includedItems?: MealIncludedItem[] | null
  provider: { id: string; businessName: string; logo?: string | null; status: string; acceptsDelivery: boolean; acceptsPickup: boolean }
}

export interface JunaOfferItem {
  id: string
  offerId: string
  mealId: string
  meal: JunaOfferMeal
}

export interface JunaOffer {
  id: string
  name: string
  price: number
  mealsIncluded: number
  mealType: MealType
  validityDays: number
  bonusMeals: number
  promoLabel?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  items: JunaOfferItem[]
}

export interface JunaPurchaseItemSnapshot {
  mealId: string
  providerId: string
  providerName: string
  name: string
  description?: string | null
  imageUrl?: string | null
  includedItems?: MealIncludedItem[] | null
  priceAtCheckout: number
  available: boolean
}

export interface JunaPurchase {
  id: string
  userId: string
  offerId: string
  checkoutId: string
  mealsTotal: number
  mealsRemaining: number
  purchasedAt: string
  expiresAt: string
  createdAt: string
  updatedAt: string
  checkout: {
    offerNameSnapshot: string | null
    mealTypeSnapshot: MealType | null
    itemsSnapshot: JunaPurchaseItemSnapshot[]
  }
}

export interface JunaCheckoutResult {
  checkoutId: string
  paymentId: string
  reference: string | null
  status: import('@/lib/api/payments').PaymentState
  purchaseId: string | null
  message: string
}

export interface JunaOrder {
  id: string
  orderNumber: string
  userId: string
  // Présent uniquement quand le backend l'inclut (vue restaurant/client) —
  // jamais garanti selon l'endpoint appelé.
  user?: Pick<User, 'id' | 'name' | 'email' | 'phone'>
  junaPurchaseId: string
  mealId: string | null
  mealNameSnapshot: string | null
  junaProviderIdSnapshot: string | null
  junaProviderNameSnapshot: string | null
  mealContentSnapshot?: { description?: string; imageUrl?: string | null; includedItems?: MealIncludedItem[] | null } | null
  mealUnitPriceSnapshot: number | null
  junaCommissionAmount: number | null
  junaQuantity: number | null
  amount: number
  providerAmount: number
  currency?: string
  status: OrderStatus
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string | null
  deliveryCity?: string | null
  pickupLocation?: string | null
  acceptedAt?: string | null
  refusedAt?: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  autoConfirmAt?: string | null
  receivedConfirmedAt?: string | null
  receivedConfirmedBy?: string | null
  junaAutoConfirmBlockedAt?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CreateJunaOrderForm {
  junaPurchaseId: string
  mealId: string
  quantity?: number
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
}

export interface MealForm {
  name: string
  description: string
  imageUrl: string
  mealType: MealType
  // Absent = ne touche pas la catégorie existante ; null = l'efface
  // explicitement (voir juna-backend/src/services/meal.service.ts).
  category?: MealCategory | null
  priceType: MealPriceType
  price?: number
  priceMin?: number
  priceMax?: number
  priceGuideline?: string
  pricings?: { label: string; price: number }[]
  includedItems?: MealIncludedItem[]
}

// ============================================================
// LES BONS PLANS
// ============================================================

export type BonPlanLineRole = 'MAIN' | 'ADDON'
export type BonPlanPriceMode = 'FIXED' | 'VARIANT' | 'FREE_AMOUNT'
export type BonPlanOrderStatus = 'PAID' | 'ACCEPTED' | 'REFUSED' | 'COMPLETED' | 'REFUND_PENDING' | 'REFUNDED'
export type BonPlanRefundStatus = 'OPEN' | 'CONFIRMED'
export type BonPlanPayoutMode = 'MANUAL' | 'TRIGGERED'
export type BonPlanPayoutStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED'

export interface BonPlanCatalogueProvider {
  id: string
  businessName: string
  logo?: string | null
  acceptsDelivery: boolean
  acceptsPickup: boolean
  cityId?: string | null
}

export interface BonPlanCatalogueEntry {
  provider: BonPlanCatalogueProvider
  meals: Meal[]
}

export interface BonPlanCatalogue {
  items: BonPlanCatalogueEntry[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface BonPlanMealDetail {
  meal: Meal & { provider: BonPlanCatalogueProvider & { status: string } }
  addons: Meal[]
}

// Une ligne telle qu'envoyée par le client (devis et paiement) - jamais un
// montant calculé côté client.
export interface BonPlanLineInput {
  role: BonPlanLineRole
  mealId: string
  pricingId?: string
  freeAmount?: number
  quantity: number
}

// Item-only, public and non-payable preview. Reception is chosen in the next step.
export interface BonPlanPreviewInput { providerId: string; lines: BonPlanLineInput[] }
export interface BonPlanPreview {
  providerId: string
  lines: BonPlanResolvedLine[]
  totalAmount: number
  commissionAmount: number
  netAmount: number
}

export interface BonPlanCompositionInput {
  providerId: string
  lines: BonPlanLineInput[]
  deliveryMethod: DeliveryMethod
  deliveryAddress?: string
  deliveryCity?: string
  pickupLocation?: string
  note?: string
}

// Ligne telle que retarifée et figée par le serveur (réponse du devis, et
// snapshot stocké sur la commande).
export interface BonPlanResolvedLine {
  role: BonPlanLineRole
  mealId: string
  mealNameSnapshot: string
  priceMode: BonPlanPriceMode
  pricingId: string | null
  pricingLabelSnapshot: string | null
  unitPrice: number
  quantity: number
  includedItemsSnapshot: MealIncludedItem[] | null
}

export interface BonPlanQuote {
  providerId: string
  deliveryMethod: DeliveryMethod
  deliveryAddress: string | null
  deliveryCity: string | null
  pickupLocation: string | null
  note: string | null
  lines: BonPlanResolvedLine[]
  totalAmount: number
  commissionAmount: number
  netAmount: number
}

export interface CreateBonPlanCheckoutPayload extends BonPlanCompositionInput {
  clientRequestId: string
  phoneNumber: string
  provider: import('@/lib/utils/payment').MobileMoneyProvider
  // Montant du dernier devis affiché et confirmé - jamais recalculé côté
  // client (voir revue backend : sinon un prix modifié entre devis et
  // paiement serait débité sans confirmation).
  expectedTotalAmount: number
}

export interface BonPlanCheckoutResult {
  checkoutId: string
  paymentId: string
  reference: string | null
  status: import('@/lib/api/payments').PaymentState
  orderId: string | null
  message: string
}

export interface BonPlanOrderLine {
  id: string
  orderId: string
  role: BonPlanLineRole
  // Purement informatif : un plat supprimé après coup ne doit jamais casser
  // l'affichage, toujours lire mealNameSnapshot.
  mealId: string | null
  mealNameSnapshot: string
  priceMode: BonPlanPriceMode
  pricingId: string | null
  pricingLabelSnapshot: string | null
  unitPrice: number
  quantity: number
  includedItemsSnapshot: MealIncludedItem[] | null
}

export interface BonPlanRefund {
  id: string
  orderId: string
  amount: number
  reason: string
  status: BonPlanRefundStatus
  reference: string | null
  adminActorId: string | null
  confirmedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface BonPlanOrder {
  id: string
  orderNumber: string
  userId: string
  // Présent uniquement selon l'endpoint appelé (vue resto/client/détail).
  user?: Pick<User, 'id' | 'name' | 'email' | 'phone'>
  providerId: string
  provider?: { id: string; businessName: string }
  checkoutId: string
  totalAmount: number
  commissionAmount: number
  netAmount: number
  status: BonPlanOrderStatus
  deliveryMethod: DeliveryMethod
  deliveryAddress: string | null
  deliveryCity: string | null
  pickupLocation: string | null
  note: string | null
  acceptedAt: string | null
  refusedAt: string | null
  refusalReason: string | null
  receivedConfirmedAt: string | null
  receivedConfirmedBy: string | null
  // Posé dès l'ouverture d'une réclamation ou d'un remboursement - n'est pas
  // un remboursement confirmé, juste une commande exclue de tout lot tant
  // qu'il reste posé.
  payoutBlockedAt: string | null
  lines?: BonPlanOrderLine[]
  refund?: BonPlanRefund | null
  createdAt: string
  updatedAt: string
}

export interface BonPlanPayoutLotOrder {
  id: string
  payoutId: string
  orderId: string
  amount: number
}

export interface BonPlanPayoutLot {
  id: string
  providerId: string
  amount: number
  status: BonPlanPayoutStatus
  mode: BonPlanPayoutMode
  reference: string | null
  manualReference: string | null
  manualNote: string | null
  needsReview: boolean
  reviewReason: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
  payoutOrders: BonPlanPayoutLotOrder[]
}

export interface BonPlanPayoutLotDetail extends BonPlanPayoutLot {
  payoutOrders: Array<BonPlanPayoutLotOrder & { order: BonPlanOrder }>
}

export type BonPlanTicketCategory = import('@/lib/api/tickets').TicketCategory
export type BonPlanTicketStatus = import('@/lib/api/tickets').TicketStatus

export interface BonPlanTicket {
  id: string
  userId: string
  bonPlanOrderId: string
  category: BonPlanTicketCategory
  subject: string
  description: string
  status: BonPlanTicketStatus
  resolutionNote: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
  bonPlanOrder?: { id: string; orderNumber: string; status: BonPlanOrderStatus } | null
}

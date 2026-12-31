import { getApiBaseUrl } from './apiConfig';
import { fetchWithSessionRefresh } from './authService';
import { parseApiError } from './apiClient';

export interface WinFlashPromotion {
  id: string;
  activityId: string;
  partnerId: string;
  title: string;
  description: string;
  offerType: 'percentage' | 'bogo' | 'bundle' | 'gift' | 'custom';
  originalPrice: number | null;
  promotionalPrice: number | null;
  discountPercent: number;
  startsAt: string;
  endsAt: string;
  quantityLimit: number | null;
  claimedCount: number;
  redeemedCount: number;
  remainingQuantity: number | null;
  claimValidityHours: number;
  status: 'draft' | 'active' | 'paused' | 'expired' | 'exhausted';
  activity?: {
    id: string;
    name: string;
    city?: string;
    category?: string;
    imageUrl?: string;
  };
  userClaim?: {
    id: string;
    status: string;
    claimedAt: string;
    expiresAt: string;
    redeemedAt: string | null;
  } | null;
}

export interface OfferClaimResult {
  claimId: string;
  promotionId: string;
  code: string;
  qrPayload: string;
  status: string;
  claimedAt: string;
  expiresAt: string;
}

export interface PromotionStatistics {
  impressions: number;
  views: number;
  claimed: number;
  redeemed: number;
  redemptionRate: number;
  declaredRevenue: number;
  quantityLimit: number | null;
  remainingQuantity: number | null;
}

export async function getActivePromotions(params: { city?: string; category?: string; page?: number; limit?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.city) qs.set('city', params.city);
  if (params.category) qs.set('category', params.category);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/promotions/active${suffix}`, { method: 'GET' });
  if (!res.ok) throw await parseApiError(res, 'Impossible de charger les promotions actives.');
  return (await res.json()) as { promotions: WinFlashPromotion[]; page: number; limit: number; total: number; hasMore: boolean };
}

export async function getPromotionDetail(id: string): Promise<WinFlashPromotion> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/promotions/${id}`, { method: 'GET' });
  if (!res.ok) throw await parseApiError(res, 'Promotion introuvable.');
  const payload = await res.json();
  return payload.promotion;
}

export async function claimPromotion(id: string): Promise<OfferClaimResult> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/promotions/${id}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de réclamer cette offre.');
  const payload = await res.json();
  return payload.claim;
}

export async function createPartnerPromotion(payload: Record<string, unknown>): Promise<WinFlashPromotion> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/promotions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de créer la promotion.');
  const data = await res.json();
  return data.promotion;
}

export async function updatePartnerPromotion(id: string, payload: Record<string, unknown>): Promise<WinFlashPromotion> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/promotions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de modifier la promotion.');
  const data = await res.json();
  return data.promotion;
}

export async function redeemPromotionCode(params: { code: string; declaredAmount?: number }) {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/promotions/redeem`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw await parseApiError(res, 'Code invalide ou déjà utilisé.');
  return (await res.json()) as {
    success: boolean;
    claimId: string;
    promotionId: string;
    promotionTitle: string;
    redeemedAt: string;
    declaredAmount: number;
    statistics: PromotionStatistics | null;
  };
}

export async function getPartnerPromotionStats(id: string) {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/promotions/${id}/statistics`, { method: 'GET' });
  if (!res.ok) throw await parseApiError(res, 'Impossible de charger les statistiques.');
  return (await res.json()) as {
    promotionId: string;
    title: string;
    status: string;
    startsAt: string;
    endsAt: string;
    statistics: PromotionStatistics;
  };
}

export interface ScanVenuePromoResult {
  success: boolean;
  requiresCode: boolean;
  message?: string;
  claimId?: string;
  promotionId?: string;
  promotionTitle?: string;
  venueName?: string;
  activityId: string;
  redeemedAt?: string;
  status?: string;
}

/**
 * Client : Scanne le QR Comptoir du lieu pour consommer son offre WIN FLASH réclamée.
 */
export async function scanVenueToRedeemPromoClaim(params: {
  qrPayload: string;
  claimId?: string;
}): Promise<ScanVenuePromoResult> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/promotions/claims/scan-venue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de valider cette offre avec ce QR Code.');
  return (await res.json()) as ScanVenuePromoResult;
}

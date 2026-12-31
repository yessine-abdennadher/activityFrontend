import { getApiBaseUrl } from './apiConfig';
import { fetchWithSessionRefresh } from './authService';
import { parseApiError } from './apiClient';

export interface ResolvedVenuePromo {
  claimId: string;
  promotionId: string;
  title: string;
  discountPercent: number;
}

export interface ResolvedVenueLoyalty {
  action: 'stamp' | 'redeem';
  stampsCount: number;
  requiredStamps: number;
  rewardLabel: string;
  rewardReady: boolean;
}

export interface ResolveVenueQrResult {
  success: boolean;
  mode: 'dynamic' | 'static';
  activityId: string;
  venueName: string;
  loyaltyActive: boolean;
  availableActions: ('promo' | 'loyalty')[];
  promo: ResolvedVenuePromo | null;
  loyalty: ResolvedVenueLoyalty | null;
}

/**
 * Resolves a scanned venue QR code from the global Home scanner.
 * Detects whether the user has an active WIN FLASH claim and/or a Loyalty Card.
 */
export async function resolveVenueQr(qrPayload: string): Promise<ResolveVenueQrResult> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/qr/resolve-venue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ qrPayload }),
  });
  if (!res.ok) {
    throw await parseApiError(res, 'QR Code invalide ou expiré.');
  }
  return (await res.json()) as ResolveVenueQrResult;
}

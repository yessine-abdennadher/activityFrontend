import { getApiBaseUrl } from './apiConfig';
import { fetchWithSessionRefresh, getAuthToken } from './authService';
import type {
  PartnerActivitiesResponse,
  PartnerActivityItem,
  PartnerActivityInput,
  PartnerSubscriptionInfo,
} from '../types';

export type {
  PartnerActivitiesResponse,
  PartnerActivityItem,
  PartnerActivityInput,
  PartnerSubscriptionInfo,
};

function getHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Récupérer les activités et les métriques de l'établissement du partenaire
 */
export async function fetchPartnerMyActivities(): Promise<PartnerActivitiesResponse> {
  const url = `${getApiBaseUrl()}/activities/partner/my-activities`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de récupérer vos activités partenaires.');
  }

  return data;
}

/**
 * Créer une nouvelle activité / offre pour son restaurant ou établissement
 */
export async function createPartnerActivity(
  input: PartnerActivityInput
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(input),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Échec lors de la création de l'activité.");
  }

  return data.activity;
}

/**
 * Récupérer l'état de l'abonnement du partenaire et le temps restant avant expiration
 */
export async function fetchPartnerSubscription(): Promise<PartnerSubscriptionInfo> {
  const url = `${getApiBaseUrl()}/auth/me`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Impossible de récupérer les détails de l'abonnement.");
  }

  const user = data.user;
  return {
    tier: user.partnerTier || 'standard',
    requestedTier: user.requestedTier || 'standard',
    billingCycle: user.requestedBillingCycle || 'monthly',
    status: user.subscriptionStatus || 'none',
    startedAt: user.subscriptionStartedAt,
    expiresAt: user.subscriptionExpiresAt,
    daysRemaining: user.daysRemaining || 0,
    isExpiringSoon: user.isExpiringSoon || false,
  };
}


/**
 * Mettre à jour une activité existante de son établissement
 */
export async function updatePartnerActivity(
  activityId: string,
  input: Partial<PartnerActivityInput>
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/${activityId}`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(input),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Échec de la mise à jour de l'activité.");
  }

  return data.activity;
}

/**
 * Supprimer une activité de son établissement
 */
export async function deletePartnerActivity(activityId: string): Promise<boolean> {
  const url = `${getApiBaseUrl()}/activities/${activityId}`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Échec de la suppression de l'activité.");
  }

  return true;
}

/**
 * Basculer le mode électricité / lumière garantie en direct
 */
export async function togglePartnerPowerMode(
  activityId: string,
  powerBackupMode: boolean
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/power-mode`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify({ powerBackupMode }),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de modifier le mode électricité / lumière.');
  }

  return data.activity;
}

/**
 * Configurer une promotion exclusive (Réservé Partenaire Pro)
 */
export async function updatePartnerPromotion(
  activityId: string,
  promotion: {
    isPromo: boolean;
    offerType?: 'percentage' | 'bogo' | 'bundle' | 'gift' | 'custom';
    promoType?: 'all' | 'item';
    discountPercent: number;
    targetItem?: string;
    originalPrice?: number;
    promoPrice?: number;
    promoLabel: string;
    validUntil?: string;
  }
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/promotion`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(promotion),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de configurer la promotion.');
  }

  return data.activity;
}

/**
 * Désactiver / supprimer une promotion (Réservé Partenaire Pro)
 */
export async function deletePartnerPromotion(
  activityId: string
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/promotion`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de désactiver la promotion.');
  }

  return data.activity;
}

/**
 * Publier un événement spécial / soirée musicale (Réservé Partenaire Pro)
 */
export async function addPartnerEvent(
  activityId: string,
  event: {
    title: string;
    image?: string;
    date?: string;
    time?: string;
    description?: string;
    category?: string;
    price?: number;
    startDate?: string;
  }
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/events`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(event),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Impossible d'ajouter l'événement.");
  }

  return data.activity;
}

/**
 * Modifier un événement existant (Réservé Partenaire Pro)
 */
export async function updatePartnerEvent(
  activityId: string,
  eventId: string,
  event: {
    title?: string;
    image?: string;
    date?: string;
    time?: string;
    description?: string;
    category?: string;
    price?: number;
    startDate?: string;
  }
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/events/${eventId}`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(event),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Impossible de modifier l'événement.");
  }

  return data.activity;
}

/**
 * Supprimer un événement (Réservé Partenaire Pro)
 */
export async function deletePartnerEvent(
  activityId: string,
  eventId: string
): Promise<PartnerActivityItem> {
  const url = `${getApiBaseUrl()}/activities/partner/${activityId}/events/${eventId}`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || "Impossible de supprimer l'événement.");
  }

  return data.activity;
}

export interface PartnerPushQuota {
  tier: 'standard' | 'pro' | 'premium';
  monthlyAllowed: number;
  usedThisMonth: number;
  remainingQuota: number;
  canSend: boolean;
  quotaResetAt: string;
  nextResetDate: string;
  history: Array<{
    sentAt: string;
    title: string;
    campaignType: string;
    audienceCount: number;
  }>;
}

export interface PartnerPushCampaignInput {
  title: string;
  body: string;
  campaignType: 'geo_proximity' | 'event' | 'promo';
  activityId?: string | null;
  customRadiusKm?: number;
}

export interface PartnerPushCampaignResponse {
  success: boolean;
  deliveredPushCount: number;
  audienceCount: number;
  inAppNotificationId: string;
  quota: {
    tier: string;
    monthlyAllowed: number;
    usedThisMonth: number;
    remainingQuota: number;
  };
}

/**
 * Récupère l'état actuel des quotas push du partenaire (2/mois Pro, 10/mois Premium)
 */
export async function fetchPartnerPushQuota(): Promise<PartnerPushQuota> {
  const url = `${getApiBaseUrl()}/partner/campaigns/push/quota`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de récupérer vos quotas push.');
  }

  return data.quota;
}

/**
 * Diffuser une campagne de notification push ciblée et In-App
 */
export async function sendPartnerPushCampaign(
  input: PartnerPushCampaignInput
): Promise<PartnerPushCampaignResponse> {
  const url = `${getApiBaseUrl()}/partner/campaigns/push`;
  const response = await fetchWithSessionRefresh(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(input),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Impossible de diffuser la notification push.');
  }

  return data;
}




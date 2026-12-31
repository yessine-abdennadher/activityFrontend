import { getApiBaseUrl } from './apiConfig';
import { fetchWithSessionRefresh } from './authService';
import { parseApiError } from './apiClient';

export type LiveOpeningStatus = 'open' | 'closed' | 'unknown';
export type LiveAvailabilityStatus = 'available' | 'busy' | 'full' | 'unknown';
export type LiveBinaryStatus = 'on' | 'off' | 'unknown';

export type CommunityReportType =
  | 'closed'
  | 'wrong_price'
  | 'promo_unavailable'
  | 'wrong_hours'
  | 'wrong_contact'
  | 'ac_unavailable'
  | 'power_issue';

export interface ResolvedLiveSignal<T extends string = string> {
  status: T;
  confirmed: boolean;
  expired: boolean;
  updatedAt: string | null;
  expiresAt: string | null;
  source: 'partner' | 'community' | 'system' | null;
}

export interface LiveFreshnessMissingAction {
  key: string;
  points: number;
  label: string;
}

export interface EffectivePowerStatus {
  status: 'on' | 'off' | 'unknown';
  confirmed: boolean;
  expired: boolean;
  source: 'partner' | 'community' | 'community_override' | null;
  contestedBy: number;
  overrideCount: number;
  partnerNeedsConfirm: boolean;
  updatedAt: string | null;
  expiresAt: string | null;
}

export interface AreaOutageInfo {
  active: boolean;
  nearbyCount: number;
  radiusMeters: number;
}

export interface ActivityLiveSummary {
  activityId: string;
  effectivePower?: EffectivePowerStatus;
  areaOutage?: AreaOutageInfo;
  hasPowerBackup?: boolean;
  liveStatus: {
    opening: ResolvedLiveSignal<LiveOpeningStatus>;
    availability: ResolvedLiveSignal<LiveAvailabilityStatus>;
    power: ResolvedLiveSignal<LiveBinaryStatus>;
    airConditioning: ResolvedLiveSignal<LiveBinaryStatus>;
  };
  powerReports: {
    yesVotes: number;
    noVotes: number;
    lastReportAt: string | null;
    lastReportStatus: 'light_on' | 'light_off' | null;
  };
  communityAlerts: {
    reportType: CommunityReportType;
    distinctUsers: number;
    lastReportedAt: string;
  }[];
  verification: {
    hours: { verifiedAt: string | null; fresh: boolean };
    prices: { verifiedAt: string | null; fresh: boolean };
    menu: { verifiedAt: string | null; fresh: boolean };
    contact: { verifiedAt: string | null; fresh: boolean };
    lastPartnerConfirmationAt: string | null;
    partnerConfirmationFresh: boolean;
  };
  reliabilityScore: number;
  freshnessBreakdown: {
    hours: number;
    prices: number;
    contact: number;
    profile: number;
    confirmation: number;
    reports: number;
  };
}

export interface PartnerLiveUpdatePayload {
  opening?: LiveOpeningStatus;
  openingExpiresAt?: string;
  availability?: LiveAvailabilityStatus;
  power?: LiveBinaryStatus;
  airConditioning?: LiveBinaryStatus;
}

export interface PartnerFreshnessResponse {
  activityId: string;
  reliabilityScore: number;
  breakdown: ActivityLiveSummary['freshnessBreakdown'];
  missingActions: LiveFreshnessMissingAction[];
  verification: ActivityLiveSummary['verification'];
  pendingReportsCount: number;
  stalePendingReportsCount: number;
  communityAlerts: ActivityLiveSummary['communityAlerts'];
}

export async function getActivityLive(activityId: string): Promise<ActivityLiveSummary> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/activities/${activityId}/live`, {
    method: 'GET',
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de charger le statut en direct.');
  return (await res.json()) as ActivityLiveSummary;
}

export async function updatePartnerLiveStatus(
  activityId: string,
  payload: PartnerLiveUpdatePayload
): Promise<ActivityLiveSummary> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/activities/${activityId}/live`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de mettre à jour le statut en direct.');
  return (await res.json()) as ActivityLiveSummary;
}

export async function verifyPartnerActivityInfo(
  activityId: string,
  fields: ('hours' | 'prices' | 'menu' | 'contact')[] = ['hours', 'prices', 'menu', 'contact']
) {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/activities/${activityId}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de confirmer les informations.');
  return (await res.json()) as PartnerFreshnessResponse & { confirmedFields: string[] };
}

export async function getPartnerActivityFreshness(activityId: string): Promise<PartnerFreshnessResponse> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/partner/activities/${activityId}/freshness`, {
    method: 'GET',
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de charger le score de fiabilité.');
  return (await res.json()) as PartnerFreshnessResponse;
}

export async function submitActivityReport(
  activityId: string,
  reportType: CommunityReportType,
  reportedValue = ''
) {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/activities/${activityId}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportType, reportedValue }),
  });
  if (!res.ok) throw await parseApiError(res, "Impossible d'envoyer le signalement.");
  return (await res.json()) as {
    success: boolean;
    report: {
      id: string;
      activityId: string;
      reportType: CommunityReportType;
      status: string;
      expiresAt: string;
    };
  };
}

export async function resolvePartnerReport(
  activityId: string,
  reportId: string,
  status: 'confirmed' | 'dismissed'
) {
  const res = await fetchWithSessionRefresh(
    `${getApiBaseUrl()}/partner/activities/${activityId}/reports/${reportId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }
  );
  if (!res.ok) throw await parseApiError(res, 'Impossible de traiter le signalement.');
  return (await res.json()) as {
    success: boolean;
    report: { id: string; status: string; resolvedAt: string };
  };
}

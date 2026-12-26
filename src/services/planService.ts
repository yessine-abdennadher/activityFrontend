import { getApiBaseUrl } from './apiConfig';
import { fetchWithSessionRefresh } from './authService';
import { parseApiError } from './apiClient';

export type PlanTransportation = 'walking' | 'car' | 'taxi';

export interface PlanRequest {
  cityId: string;
  totalBudget: number;
  groupSize: number;
  startAt: string;
  availableMinutes: number;
  transportation: PlanTransportation;
  preferences?: string[];
}

export interface WinPlanStep {
  order: number;
  slotType: string;
  activityId: string;
  name: string;
  category: string;
  type: string;
  city: string;
  address: string;
  imageUrl: string;
  coordinates: { latitude: number; longitude: number } | null;
  arrivalTime: string;
  departureTime: string;
  durationMinutes: number;
  travelMinutesFromPrev: number;
  distanceKmFromPrev: number;
  transportCostFromPrev: number;
  originalCost: number;
  estimatedCost: number;
  discountApplied: number;
  promotionTitle: string;
  matchScore: number;
  reliabilityScore: number;
  isOpenForSlot: boolean;
}

export interface WinPlanSummary {
  stepsCount: number;
  activitiesCost: number;
  transportCost: number;
  totalEstimatedCost: number;
  savingsFromPromos: number;
  withinBudget: boolean;
  budgetDelta?: number;
  totalDistanceKm: number;
  totalTravelMinutes: number;
  totalDurationMinutes: number;
  startTime?: string;
  endTime?: string;
  withinTimeWindow: boolean;
  allOpen?: boolean;
}

export interface WinPlan {
  id?: string;
  title?: string;
  cityId: string;
  totalBudget: number;
  groupSize: number;
  startAt: string;
  availableMinutes: number;
  transportation: PlanTransportation;
  preferences?: string[];
  steps: WinPlanStep[];
  summary: WinPlanSummary;
  warnings?: string[];
  shareText: string;
  createdAt?: string;
}

export async function generateWinPlan(request: PlanRequest): Promise<WinPlan> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/plans/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de générer le programme.');
  const payload = await res.json();
  return payload.plan as WinPlan;
}

export async function replaceWinPlanStep(plan: WinPlan, stepOrder: number): Promise<WinPlan> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/plans/replace-step`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cityId: plan.cityId,
      totalBudget: plan.totalBudget,
      groupSize: plan.groupSize,
      startAt: plan.startAt,
      availableMinutes: plan.availableMinutes,
      transportation: plan.transportation,
      preferences: plan.preferences || [],
      steps: plan.steps,
      stepOrder,
    }),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de remplacer cette étape.');
  const payload = await res.json();
  return payload.plan as WinPlan;
}

export async function recalculateWinPlan(plan: WinPlan): Promise<WinPlan> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/plans/recalculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cityId: plan.cityId,
      totalBudget: plan.totalBudget,
      groupSize: plan.groupSize,
      startAt: plan.startAt,
      availableMinutes: plan.availableMinutes,
      transportation: plan.transportation,
      preferences: plan.preferences || [],
      steps: plan.steps,
    }),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de recalculer le programme.');
  const payload = await res.json();
  return payload.plan as WinPlan;
}

export async function saveWinPlan(plan: WinPlan, title?: string): Promise<WinPlan> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      cityId: plan.cityId,
      totalBudget: plan.totalBudget,
      groupSize: plan.groupSize,
      startAt: plan.startAt,
      availableMinutes: plan.availableMinutes,
      transportation: plan.transportation,
      preferences: plan.preferences || [],
      steps: plan.steps,
    }),
  });
  if (!res.ok) throw await parseApiError(res, 'Impossible de sauvegarder le programme.');
  const payload = await res.json();
  return payload.plan as WinPlan;
}

export async function getMyWinPlans(): Promise<WinPlan[]> {
  const res = await fetchWithSessionRefresh(`${getApiBaseUrl()}/plans/my`, { method: 'GET' });
  if (!res.ok) throw await parseApiError(res, 'Impossible de charger vos programmes.');
  const payload = await res.json();
  return (payload.plans || []) as WinPlan[];
}

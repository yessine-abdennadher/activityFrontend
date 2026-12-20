import { Activity } from '../../types';

export interface ExploreFilterState {
  query: string;
  category: string;
  budget: string;
  distance: string;
  intent?: string;
  wifi?: boolean;
  parking?: boolean;
}

export const INITIAL_EXPLORE_FILTERS: ExploreFilterState = {
  query: '',
  category: '',
  budget: '',
  distance: '',
  intent: '',
  wifi: false,
  parking: false,
};

export function filterActivities(
  activities: Activity[],
  filters: ExploreFilterState
): Activity[] {
  const { query, category, budget, distance, intent, wifi, parking } = filters;
  const q = query.toLowerCase().trim();

  return activities.filter((activity) => {
    const queryMatches =
      !q ||
      `${activity.name} ${activity.city} ${activity.category} ${activity.description || ''}`
        .toLowerCase()
        .includes(q);

    const categoryMatches = !category || activity.category === category;

    const budgetMatches =
      !budget ||
      (activity.price !== undefined &&
      (budget === '30'
        ? activity.price <= 30
        : budget === '10'
        ? activity.price <= 10
        : true));

    const distanceMatches =
      !distance ||
      (activity.distanceKm !== undefined &&
        (distance === '5'
          ? activity.distanceKm <= 5
          : distance === '10'
          ? activity.distanceKm <= 10
          : true));

    const intentMatches = !intent
      ? true
      : intent === 'study_work'
      ? Boolean(activity.powerOutlets && (activity.wifiQuality === 'good' || activity.wifiQuality === 'excellent') && activity.noiseLevel === 'low')
      : intent === 'match_tonight'
      ? Boolean(activity.sportsBroadcast)
      : intent === 'family'
      ? Boolean(activity.familyFriendly)
      : intent === 'nightlife'
      ? Boolean(activity.liveMusic)
      : intent === 'sports_activities'
      ? Boolean((activity.sportTypes && activity.sportTypes.length > 0) || activity.category === 'sport')
      : true;

    const wifiMatches = !wifi
      ? true
      : ['fair', 'good', 'excellent'].includes(activity.wifiQuality || '');

    const parkingMatches = !parking
      ? true
      : ['easy', 'limited'].includes(activity.parkingAccess || '');

    return queryMatches && categoryMatches && budgetMatches && distanceMatches && intentMatches && wifiMatches && parkingMatches;
  });
}

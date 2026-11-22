import React, { useEffect, useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Activity } from '../types';
import { usePreferences } from '../context/AppPreferencesContext';
import { useTranslation } from '../hooks/useTranslation';
import { ExploreActivityCard } from '../components/ExploreActivityCard';
import { ExploreActivityCardSkeleton } from '../components/ExploreActivityCardSkeleton';
import type { RecommendationFilters } from './RecommendationFlowScreen';
import { getRecommendations, localizeActivity } from '../services/activityService';
import { WIN_COLORS } from '../theme/colors';
import { getPremiumCardShadow } from '../utils/partnerTierTheme';

interface RecommendationResultsScreenProps {
  activities?: Activity[];
  filters: RecommendationFilters;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectActivity: (activity: Activity) => void;
  onNavigate: (screen: string) => void;
}

export const RecommendationResultsScreen: React.FC<RecommendationResultsScreenProps> = ({
  activities = [],
  filters,
  favorites,
  onToggleFavorite,
  onSelectActivity,
  onNavigate,
}) => {
  const { theme, isDark, language } = usePreferences();
  const { t } = useTranslation();
  const isRTL = language === 'ar';
  const premiumShadow = getPremiumCardShadow(isDark);

  const [sortBy, setSortBy] = useState<'rating' | 'price' | 'distance'>('rating');
  const [results, setResults] = useState<Activity[]>(activities);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    getRecommendations(filters, sortBy)
      .then((recommendedActivities) => {
        if (!active) return;
        setResults(recommendedActivities.map((a) => localizeActivity(a, language as any)));
      })
      .catch((error) => {
        console.warn('[RecommendationResultsScreen] Erreur backend recommendations:', error);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, sortBy, language]);

  // Filtres actifs formatés proprement avec icône vectorielle
  const formattedFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = [];

    if (filters.group) {
      chips.push({ key: 'group', label: filters.group, icon: 'people-outline' });
    }
    if (filters.category) {
      chips.push({ key: 'category', label: filters.category, icon: 'pricetag-outline' });
    }
    if (filters.budget) {
      chips.push({ key: 'budget', label: filters.budget, icon: 'wallet-outline' });
    }
    if (filters.mood) {
      chips.push({ key: 'mood', label: filters.mood, icon: 'heart-outline' });
    }
    if (filters.duration) {
      chips.push({ key: 'duration', label: filters.duration, icon: 'time-outline' });
    }
    if (filters.distance) {
      chips.push({ key: 'distance', label: filters.distance, icon: 'navigate-outline' });
    }
    if (filters.situation) {
      const situationLabels: Record<string, string> = {
        hot: 'Climatisé',
        rain: 'Temps pluvieux',
        powercut: 'Générateur secours',
        open_now: 'Ouvert maintenant',
        surprise_me: 'Surprise',
      };
      chips.push({
        key: 'situation',
        label: situationLabels[filters.situation] || filters.situation,
        icon: 'flash-outline',
      });
    }

    return chips;
  }, [filters]);

  const SORT_OPTIONS: Array<{
    key: 'rating' | 'price' | 'distance';
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
  }> = [
    {
      key: 'rating',
      icon: 'star-outline',
      label: t('topRated') || 'Mieux notés',
    },
    {
      key: 'price',
      icon: 'cash-outline',
      label: t('cheapest') || 'Moins chers',
    },
    {
      key: 'distance',
      icon: 'navigate-outline',
      label: t('nearest') || 'Plus proches',
    },
  ];

  const resultsCountText = isLoading
    ? (t('calculatingRecommendations') || 'Recherche...')
    : `${results.length} ${t('matchesFound') || 'idées trouvées'}`;

  const headerTitleText = t('customIdeasForYou') || 'Sur-mesure pour vous';
  const headerSubtitleText =
    t('recommendationResultsSubtitle') ||
    'Sélection intelligente selon vos envies et critères actuels';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        {...({ backgroundColor: theme.bg } as any)}
      />

      {/* Modern Floating Top Bar */}
      <View
        style={[
          styles.topBar,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        <TouchableOpacity
          onPress={() => onNavigate('recommendationFlow')}
          style={[
            styles.circleButton,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
              borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
            },
            premiumShadow,
          ]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={isRTL ? 'arrow-forward' : 'arrow-back'}
            size={20}
            color={theme.textMain}
          />
        </TouchableOpacity>

        {/* Results Counter Pill */}
        <View
          style={[
            styles.resultBadge,
            {
              backgroundColor: isDark ? 'rgba(56,189,248,0.15)' : '#E0F2FE',
              borderColor: isDark ? 'rgba(56,189,248,0.25)' : '#BAE6FD',
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <Ionicons name="sparkles" size={14} color={theme.primary} />
          )}
          <Text style={[styles.resultBadgeText, { color: theme.primary }]}>
            {resultsCountText}
          </Text>
        </View>

        {/* Filter edit shortcut */}
        <TouchableOpacity
          onPress={() => onNavigate('recommendationFlow')}
          style={[
            styles.circleButton,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
              borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
            },
            premiumShadow,
          ]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="options-outline" size={19} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Header Section (Alignement RTL / LTR dynamique) */}
        <View
          style={[
            styles.titleSection,
            { alignItems: isRTL ? 'flex-end' : 'flex-start' },
          ]}
        >
          <Text
            style={[
              styles.title,
              {
                color: theme.textMain,
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          >
            {headerTitleText}
          </Text>
          <Text
            style={[
              styles.subtitle,
              {
                color: theme.textMuted,
                textAlign: isRTL ? 'right' : 'left',
              },
            ]}
          >
            {headerSubtitleText}
          </Text>
        </View>

        {/* Active Filter Chips Scrollable */}
        {formattedFilterChips.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.chipsRow,
              { flexDirection: isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            {formattedFilterChips.map((chip) => (
              <TouchableOpacity
                key={chip.key}
                style={[
                  styles.activeChip,
                  {
                    backgroundColor: isDark ? 'rgba(56,189,248,0.14)' : '#E0F2FE',
                    borderColor: isDark ? 'rgba(56,189,248,0.28)' : 'rgba(2,132,199,0.22)',
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
                onPress={() => onNavigate('recommendationFlow')}
                activeOpacity={0.8}
              >
                <Ionicons name={chip.icon} size={13} color={theme.primary} />
                <Text style={[styles.activeChipText, { color: theme.primary }]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Modern Segmented Sort Bar */}
        <View
          style={[
            styles.sortContainer,
            premiumShadow,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
              borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          {SORT_OPTIONS.map((s) => {
            const active = sortBy === s.key;
            return (
              <TouchableOpacity
                key={s.key}
                onPress={() => setSortBy(s.key)}
                activeOpacity={0.8}
                style={[
                  styles.sortTab,
                  { flexDirection: isRTL ? 'row-reverse' : 'row' },
                  active && {
                    backgroundColor: theme.primary,
                  },
                ]}
              >
                <Ionicons
                  name={s.icon}
                  size={14}
                  color={active ? '#FFFFFF' : theme.textMuted}
                />
                <Text
                  style={[
                    styles.sortTabText,
                    {
                      color: active ? '#FFFFFF' : theme.textMuted,
                      fontFamily: active ? 'Outfit_700Bold' : 'Inter_500Medium',
                    },
                  ]}
                >
                  {s.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Results List or Skeletons / Empty State */}
        {isLoading ? (
          <View style={styles.list}>
            <ExploreActivityCardSkeleton />
            <ExploreActivityCardSkeleton />
            <ExploreActivityCardSkeleton />
          </View>
        ) : results.length > 0 ? (
          <View style={styles.list}>
            {results.map((activity, idx) => (
              <View key={activity.id} style={styles.cardWrapper}>
                {idx === 0 && (
                  <View
                    style={[
                      styles.topPickBanner,
                      {
                        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : '#EFF6FF',
                        borderColor: isDark ? 'rgba(56, 189, 248, 0.28)' : '#BFDBFE',
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                      },
                    ]}
                  >
                    <Ionicons name="sparkles" size={13} color={theme.primary} />
                    <Text style={[styles.topPickText, { color: theme.primary }]}>
                      {language === 'ar'
                        ? 'أفضل اختيار مخصص'
                        : language === 'en'
                        ? 'Top Personalized Pick'
                        : 'Meilleur match personnalisé'}
                    </Text>
                  </View>
                )}
                <ExploreActivityCard
                  activity={activity}
                  isFavorite={favorites.includes(activity.id)}
                  onToggleFavorite={() => onToggleFavorite(activity.id)}
                  onPress={() => onSelectActivity(activity)}
                />
              </View>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              premiumShadow,
              {
                backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
              },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: isDark ? 'rgba(56,189,248,0.12)' : '#E0F2FE' },
              ]}
            >
              <Ionicons name="search-outline" size={38} color={theme.primary} />
            </View>
            <Text
              style={[
                styles.emptyTitle,
                { color: theme.textMain },
              ]}
            >
              {t('noResults') || 'Aucune activité correspondante'}
            </Text>
            <Text
              style={[
                styles.emptyHint,
                { color: theme.textMuted },
              ]}
            >
              {t('emptyRecommendationHint') ||
                'Essayez d’élargir vos filtres (budget, distance ou type de groupe) pour découvrir plus d’idées de sortie.'}
            </Text>
            <TouchableOpacity
              style={[
                styles.modifyFiltersBtn,
                {
                  backgroundColor: theme.primary,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
              onPress={() => onNavigate('recommendationFlow')}
              activeOpacity={0.85}
            >
              <Ionicons name="options-outline" size={18} color="#FFF" />
              <Text style={styles.modifyFiltersBtnText}>
                {t('modifySearchFilters') || 'Ajuster mes critères'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  topBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  circleButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBadge: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
  },
  resultBadgeText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
  },
  titleSection: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Outfit_700Bold',
    marginBottom: 4,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 14,
  },
  activeChip: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  activeChipText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  sortContainer: {
    borderRadius: 16,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    gap: 4,
  },
  sortTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 12,
    gap: 5,
  },
  sortTabText: {
    fontSize: 12,
  },
  list: {
    gap: 16,
  },
  cardWrapper: {
    gap: 6,
  },
  topPickBanner: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  topPickText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  modifyFiltersBtn: {
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modifyFiltersBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
  },
});

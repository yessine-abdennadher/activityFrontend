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
import { WinPlanModal } from '../components/planning/WinPlanModal';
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [winPlanVisible, setWinPlanVisible] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMsg(null);

    getRecommendations(filters, sortBy, language)
      .then((recommendedActivities) => {
        if (!active) return;
        setResults(recommendedActivities.map((a) => localizeActivity(a, language as any)));
      })
      .catch((error) => {
        if (!active) return;
        console.warn('[RecommendationResultsScreen] Erreur backend recommendations:', error);
        setResults([]);
        setErrorMsg(
          language === 'ar'
            ? 'تعذر تحميل الاقتراحات. تحقق من الاتصال وأعد المحاولة.'
            : language === 'en'
              ? 'Unable to load recommendations. Check your connection and retry.'
              : 'Impossible de charger les recommandations. Vérifiez votre connexion et réessayez.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, sortBy, language, reloadTick]);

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

          <TouchableOpacity
            style={{
              marginTop: 12,
              alignSelf: isRTL ? 'flex-end' : 'flex-start',
              flexDirection: isRTL ? 'row-reverse' : 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#2563EB',
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 12,
            }}
            onPress={() => setWinPlanVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="map-outline" size={16} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
              {language === 'ar' ? 'إنشاء برنامج كامل (WIN PLAN)' : 'Créer un programme (WIN PLAN)'}
            </Text>
          </TouchableOpacity>
        </View>

        <WinPlanModal
          visible={winPlanVisible}
          defaultCity={filters.cityId || results[0]?.city || ''}
          defaultGroupSize={filters.groupSize || 2}
          preferences={filters.category ? [filters.category] : []}
          theme={theme}
          isDark={isDark}
          onClose={() => setWinPlanVisible(false)}
        />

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

        {/* Results List or Skeletons / Error / Empty State */}
        {isLoading ? (
          <View style={styles.list}>
            <ExploreActivityCardSkeleton />
            <ExploreActivityCardSkeleton />
            <ExploreActivityCardSkeleton />
          </View>
        ) : errorMsg ? (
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
                { backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#FEF2F2' },
              ]}
            >
              <Ionicons name="cloud-offline-outline" size={38} color="#EF4444" />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.textMain }]}>
              {language === 'ar' ? 'خطأ في الاتصال' : language === 'en' ? 'Connection error' : 'Erreur de chargement'}
            </Text>
            <Text style={[styles.emptyHint, { color: theme.textMuted }]}>{errorMsg}</Text>
            <TouchableOpacity
              style={[
                styles.modifyFiltersBtn,
                { backgroundColor: theme.primary, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
              onPress={() => setReloadTick((n) => n + 1)}
            >
              <Ionicons name="refresh-outline" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', marginLeft: isRTL ? 0 : 6, marginRight: isRTL ? 6 : 0 }}>
                {language === 'ar' ? 'إعادة المحاولة' : language === 'en' ? 'Retry' : 'Réessayer'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : results.length > 0 ? (
          <View style={styles.list}>
            {results.map((activity, idx) => (
              <View key={activity.id} style={styles.cardWrapper}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                  {(idx === 0 || typeof activity.matchScore === 'number') && (
                    <View
                      style={[
                        styles.topPickBanner,
                        {
                          backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : '#EFF6FF',
                          borderColor: isDark ? 'rgba(56, 189, 248, 0.28)' : '#BFDBFE',
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                          marginBottom: 0,
                        },
                      ]}
                    >
                      <Ionicons name="sparkles" size={13} color={theme.primary} />
                      <Text style={[styles.topPickText, { color: theme.primary }]}>
                        {typeof activity.matchScore === 'number'
                          ? `${language === 'ar' ? 'متوافق' : language === 'en' ? 'Match' : 'Compatible'} ${activity.matchScore}%`
                          : language === 'ar'
                            ? 'أفضل اختيار مخصص'
                            : language === 'en'
                              ? 'Top Personalized Pick'
                              : 'Meilleur match personnalisé'}
                      </Text>
                    </View>
                  )}
                  {activity.isSponsored && (
                    <View
                      style={[
                        styles.topPickBanner,
                        {
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                          borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                          marginBottom: 0,
                        },
                      ]}
                    >
                      <Ionicons name="megaphone-outline" size={12} color="#D97706" />
                      <Text style={[styles.topPickText, { color: '#D97706' }]}>
                        {language === 'ar' ? 'ممول' : language === 'en' ? 'Sponsored' : 'Sponsorisé'}
                      </Text>
                    </View>
                  )}
                </View>
                <ExploreActivityCard
                  activity={activity}
                  isFavorite={favorites.includes(activity.id)}
                  onToggleFavorite={() => onToggleFavorite(activity.id)}
                  onPress={() => onSelectActivity(activity)}
                />
                {((activity.reasons && activity.reasons.length > 0) || (activity.warnings && activity.warnings.length > 0)) && (
                  <View style={{ paddingHorizontal: 10, paddingTop: 6, gap: 4 }}>
                    {(activity.reasons || []).slice(0, 3).map((reason, rIdx) => (
                      <View
                        key={`reason-${rIdx}`}
                        style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 5 }}
                      >
                        <Ionicons name="checkmark-circle-outline" size={13} color="#10B981" />
                        <Text style={{ fontSize: 12, color: theme.textMuted }}>{reason}</Text>
                      </View>
                    ))}
                    {(activity.warnings || []).slice(0, 1).map((warning, wIdx) => (
                      <View
                        key={`warning-${wIdx}`}
                        style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 5 }}
                      >
                        <Ionicons name="alert-circle-outline" size={13} color="#F59E0B" />
                        <Text style={{ fontSize: 12, color: '#D97706' }}>{warning}</Text>
                      </View>
                    ))}
                  </View>
                )}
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

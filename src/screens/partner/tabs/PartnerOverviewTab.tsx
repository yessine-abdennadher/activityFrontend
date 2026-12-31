import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../../theme/theme';
import type { PartnerActivityItem, PartnerTier } from '../../../types';
import { PartnerQuickActions } from '../../../components/partner/PartnerQuickActions';
import { PartnerOnboardingProgress } from '../../../components/partner/PartnerOnboardingProgress';
import { PartnerTierStatusCard } from '../../../components/partner/PartnerTierStatusCard';
import { PartnerLiveControlCard } from '../../../components/partner/PartnerLiveControlCard';
import { PartnerVenueQrModal } from '../../../components/partner/PartnerVenueQrModal';
import { PartnerPowerConfirmModal } from '../../../components/partner/PartnerPowerConfirmModal';
import { getActivityLive } from '../../../services/liveService';
import { useTranslation } from '../../../hooks/useTranslation';
import { getPartnerTierTheme, getPremiumCardShadow } from '../../../utils/partnerTierTheme';
import { WIN_COLORS } from '../../../theme/colors';

interface PartnerOverviewTabProps {
  activity: PartnerActivityItem | null;
  effectiveTier: PartnerTier;
  isProPartner: boolean;
  isPremiumPartner: boolean;
  refreshing: boolean;
  theme: ThemeColors;
  isDark: boolean;
  onRefresh: () => Promise<void>;
  onEditPress: () => void;
  onPreviewPress: (activity: PartnerActivityItem) => void;
  onPromoPress: () => void;
  onEventPress: () => void;
  onLoyaltyPress: () => void;
  onSharePress: () => void;
  onPushPress?: () => void;
  onUpgradePress: (target: 'pro' | 'premium') => void;
  onUpgradeInfoPress: () => void;
  onSwitchToVenueTab: () => void;
}

export const PartnerOverviewTab: React.FC<PartnerOverviewTabProps> = ({
  activity,
  effectiveTier,
  isProPartner,
  isPremiumPartner,
  refreshing,
  theme,
  isDark,
  onRefresh,
  onEditPress,
  onPreviewPress,
  onPromoPress,
  onEventPress,
  onLoyaltyPress,
  onSharePress,
  onPushPress,
  onUpgradePress,
  onUpgradeInfoPress,
  onSwitchToVenueTab,
}) => {
  const imgUri = activity?.imageUrl || activity?.image;
  const isOnline = Boolean(activity?.isApproved);
  const tierTheme = getPartnerTierTheme(effectiveTier, isDark);
  const { t } = useTranslation();
  const [venueQrModalVisible, setVenueQrModalVisible] = React.useState(false);
  const [powerConfirmState, setPowerConfirmState] = React.useState<{
    visible: boolean;
    suggestedStatus: 'on' | 'off';
    overrideCount: number;
  }>({ visible: false, suggestedStatus: 'on', overrideCount: 2 });

  React.useEffect(() => {
    let active = true;
    if (!activity?.id) return;
    getActivityLive(activity.id)
      .then((live) => {
        if (!active) return;
        const eff = live?.effectivePower;
        if (eff?.partnerNeedsConfirm && (eff.status === 'on' || eff.status === 'off')) {
          setPowerConfirmState({
            visible: true,
            suggestedStatus: eff.status,
            overrideCount: eff.overrideCount || 2,
          });
        }
      })
      .catch(() => {
        // Silent if offline
      });
    return () => {
      active = false;
    };
  }, [activity?.id]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[theme.primary]}
          tintColor={theme.primary}
        />
      }
    >
      {/* 1. Carte Statut & Privilèges Partenaire */}
      <PartnerTierStatusCard
        tier={effectiveTier}
        onPressUpgrade={onUpgradePress}
        onPressInfo={onUpgradeInfoPress}
      />

      {/* 2. Actions Rapides en 1 seule ligne */}
      <PartnerQuickActions
        activity={activity}
        isPro={isProPartner}
        isPremium={isPremiumPartner}
        effectiveTier={effectiveTier}
        theme={theme}
        isDark={isDark}
        onEditPress={onEditPress}
        onPromoPress={onPromoPress}
        onEventPress={onEventPress}
        onSharePress={onSharePress}
      />

      {/* 2a. WIN LIVE — Contrôle temps réel & score de fiabilité (< 10 s) */}
      {activity?.id ? (
        <View style={{ marginBottom: 14, gap: 10 }}>
          <PartnerLiveControlCard
            activityId={activity.id}
            activityName={activity.name || 'Mon établissement'}
            theme={theme}
            isDark={isDark}
            onCreateFlashPromo={onPromoPress}
          />
          <TouchableOpacity
            style={[
              styles.pushCampaignBanner,
              {
                backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                borderColor: theme.cardBorder,
                marginBottom: 0,
              },
              getPremiumCardShadow(isDark),
            ]}
            onPress={() => setVenueQrModalVisible(true)}
            activeOpacity={0.85}
          >
            <View style={[styles.pushBannerIconBox, { backgroundColor: WIN_COLORS.blue }]}>
              <Ionicons name="qr-code" size={18} color={WIN_COLORS.white} />
            </View>
            <View style={styles.pushBannerContent}>
              <Text
                style={[
                  styles.pushBannerTitle,
                  { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 },
                ]}
                numberOfLines={1}
              >
                {t('venueQrOpenBtn')}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }} numberOfLines={1}>
                {t('venueQrOpenSub')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      ) : null}

      {activity?.id ? (
        <PartnerVenueQrModal
          visible={venueQrModalVisible}
          activityId={activity.id}
          activityName={activity.name}
          onClose={() => setVenueQrModalVisible(false)}
          theme={theme}
          isDark={isDark}
        />
      ) : null}

      {activity?.id ? (
        <PartnerPowerConfirmModal
          visible={powerConfirmState.visible}
          activityId={activity.id}
          activityName={activity.name || 'Mon établissement'}
          suggestedStatus={powerConfirmState.suggestedStatus}
          overrideCount={powerConfirmState.overrideCount}
          onClose={() => setPowerConfirmState((prev) => ({ ...prev, visible: false }))}
          onConfirmed={() => {
            onRefresh();
          }}
          theme={theme}
          isDark={isDark}
        />
      ) : null}

      {/* 2b. Bannière Campagne Push Ciblée (2/mois Pro, 10/mois Premium) */}
      <TouchableOpacity
        style={[
          styles.pushCampaignBanner,
          {
            backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
            borderColor: isPremiumPartner
              ? WIN_COLORS.purple
              : isProPartner
              ? WIN_COLORS.blue
              : isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : WIN_COLORS.slate200,
          },
          getPremiumCardShadow(isDark),
        ]}
        onPress={onPushPress}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.pushBannerIconBox,
            {
              backgroundColor: isPremiumPartner
                ? WIN_COLORS.purple
                : isProPartner
                ? WIN_COLORS.blue
                : WIN_COLORS.slate600,
            },
          ]}
        >
          <Ionicons name="paper-plane" size={18} color={WIN_COLORS.white} />
        </View>

        <View style={styles.pushBannerContent}>
          <View style={styles.pushBannerTitleRow}>
            <Text
              style={[
                styles.pushBannerTitle,
                { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 },
              ]}
              numberOfLines={1}
            >
              Diffuser un Push
            </Text>
            <View
              style={[
                styles.pushQuotaBadge,
                {
                  backgroundColor: isPremiumPartner
                    ? 'rgba(147, 51, 234, 0.15)'
                    : isProPartner
                    ? 'rgba(37, 99, 235, 0.15)'
                    : isDark
                    ? '#334155'
                    : '#E2E8F0',
                },
              ]}
            >
              <Text
                style={[
                  styles.pushQuotaBadgeText,
                  {
                    color: isPremiumPartner
                      ? WIN_COLORS.purple
                      : isProPartner
                      ? WIN_COLORS.blue
                      : theme.textMuted,
                  },
                ]}
              >
                {isPremiumPartner ? '10 / mois' : isProPartner ? '2 / mois' : 'Pro & VIP'}
              </Text>
            </View>
          </View>
          <Text
            style={[
              styles.pushBannerSubText,
              { color: isDark ? WIN_COLORS.slate400 : WIN_COLORS.slate500 },
            ]}
            numberOfLines={1}
          >
            {isPremiumPartner
              ? 'Alertez vos abonnés pour vos soirées & offres flash'
              : isProPartner
              ? 'Alertez les utilisateurs dans un rayon de 15 km'
              : 'Activez les alertes géolocalisées pour booster vos visites'}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={isDark ? WIN_COLORS.slate400 : WIN_COLORS.slate500}
        />
      </TouchableOpacity>

      {/* 3. Carte Résumé "Vue Client" harmonisée et épurée */}
      {activity && (
        <View
          style={[
            styles.venuePreviewCard,
            { backgroundColor: theme.cardBg },
            getPremiumCardShadow(isDark),
          ]}
        >
          <View style={styles.previewHeaderRow}>
            <Text style={[styles.previewSectionTitle, { color: theme.textMuted }]}>
              APERÇU EN LIGNE
            </Text>
            <TouchableOpacity
              style={styles.seeFullBtn}
              onPress={onSwitchToVenueTab}
              activeOpacity={0.7}
            >
              <Text style={[styles.seeFullBtnText, { color: tierTheme.accent }]}>
                Gérer la fiche
              </Text>
              <Ionicons name="arrow-forward" size={13} color={tierTheme.accent} />
            </TouchableOpacity>
          </View>

          <View style={styles.venueRow}>
            {imgUri ? (
              <Image source={{ uri: imgUri }} style={styles.venueImg} />
            ) : (
              <View style={[styles.venueImgPlaceholder, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
                <Ionicons name="restaurant-outline" size={26} color={theme.textMuted} />
              </View>
            )}

            <View style={styles.venueInfoCol}>
              <View style={styles.venueTitleRow}>
                <Text style={[styles.venueName, { color: theme.textMain }]} numberOfLines={1}>
                  {activity.name}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: isOnline ? '#DCFCE7' : '#FEF3C7' },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      { color: isOnline ? '#15803D' : '#B45309' },
                    ]}
                  >
                    {isOnline ? 'En ligne' : 'En attente'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.venueSubText, { color: theme.textMuted }]}>
                {activity.city} · {activity.category}
              </Text>

              <View style={styles.venueMetaRow}>
                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.ratingText}>
                    {activity.reviewsCount && activity.reviewsCount > 0 ? activity.rating || 0 : 0} ({activity.reviewsCount || 0})
                  </Text>
                </View>
                <Text style={{ color: tierTheme.accent, fontWeight: '800', fontSize: 12.5 }}>
                  {activity.price} DT
                </Text>
              </View>
            </View>
          </View>

          {/* Bouton Proéminent : Voir comme un client (Pilule pleine aux couleurs du palier) */}
          <TouchableOpacity
            style={[
              styles.previewClientBtn,
              { backgroundColor: tierTheme.accent },
            ]}
            onPress={() => onPreviewPress(activity)}
            activeOpacity={0.85}
          >
            <View style={styles.previewBtnLeft}>
              <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
              <Text style={styles.previewClientBtnText}>
                Voir comme un client
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* 3b. Carte de Fidélité Digitale (5+1) */}
      {activity && (
        <TouchableOpacity
          style={[
            styles.loyaltyBanner,
            { backgroundColor: theme.cardBg },
            getPremiumCardShadow(isDark),
            activity.loyaltyProgram?.isActive && { borderColor: tierTheme.border },
          ]}
          onPress={onLoyaltyPress}
          activeOpacity={0.82}
        >
          <View style={styles.loyaltyLeft}>
            <View
              style={[
                styles.loyaltyIconCircle,
                {
                  backgroundColor: activity.loyaltyProgram?.isActive
                    ? tierTheme.accent
                    : isDark ? '#1E293B' : '#F1F5F9',
                },
              ]}
            >
              <Ionicons
                name={activity.loyaltyProgram?.isActive ? 'ribbon' : 'ribbon-outline'}
                size={18}
                color={activity.loyaltyProgram?.isActive ? '#FFFFFF' : tierTheme.accent}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.loyaltyTitle, { color: theme.textMain }]}>
                {activity.loyaltyProgram?.isActive
                  ? 'Carte de Fidélité Active'
                  : 'Créer une Carte de Fidélité (5+1)'}
              </Text>
              <Text style={[styles.loyaltySub, { color: theme.textMuted }]} numberOfLines={1}>
                {activity.loyaltyProgram?.isActive
                  ? `${activity.loyaltyProgram.rewardLabel} · ${activity.loyaltyProgram.requiredStamps} tampons`
                  : 'Fidélisez vos clients : ex. 5 visites = 6ème offert'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={16} color={tierTheme.accent} />
        </TouchableOpacity>
      )}

      {/* 4. Guide de démarrage / Checklist (Refermable ou masqué à 100%) */}
      {activity && (
        <PartnerOnboardingProgress
          activity={activity}
          theme={theme}
          isDark={isDark}
          onActionPress={(_stepKey) => {
            onEditPress();
          }}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  venuePreviewCard: {
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  previewSectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  seeFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeFullBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  venueImg: {
    width: 72,
    height: 72,
    borderRadius: 16,
  },
  venueImgPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  venueInfoCol: {
    flex: 1,
    gap: 3,
  },
  venueTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  venueName: {
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  venueSubText: {
    fontSize: 12,
  },
  venueMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F59E0B',
  },
  previewClientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  previewBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewClientBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  loyaltyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  loyaltyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  loyaltyIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loyaltyTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  loyaltySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  pushCampaignBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.2,
    marginBottom: 14,
    gap: 12,
  },
  pushBannerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pushBannerContent: {
    flex: 1,
  },
  pushBannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  pushBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'Outfit_700Bold',
  },
  pushQuotaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  pushQuotaBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
  },
  pushBannerSubText: {
    fontSize: 11.5,
    lineHeight: 16,
    fontFamily: 'Inter_400Regular',
  },
});

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../theme/theme';
import { useTranslation } from '../../hooks/useTranslation';
import { getPremiumCardShadow } from '../../utils/partnerTierTheme';
import type { NotificationCategory } from './NotificationFilterChips';

interface NotificationEmptyStateProps {
  theme: ThemeColors;
  isDark: boolean;
  activeFilter?: NotificationCategory;
  onResetFilter?: () => void;
}

export const NotificationEmptyState: React.FC<NotificationEmptyStateProps> = ({
  theme,
  isDark,
  activeFilter = 'all',
  onResetFilter,
}) => {
  const { t } = useTranslation();

  // Configuration contextuelle selon l'onglet actif
  const getConfig = () => {
    switch (activeFilter) {
      case 'unread':
        return {
          icon: 'checkmark-done-circle-outline' as const,
          iconColor: '#10B981',
          bgCircle: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
          title: 'Vous êtes à jour !',
          subtitle: 'Toutes vos notifications ont été lues. Les nouvelles alertes apparaîtront ici.',
          btnText: 'Voir toutes les notifications',
        };
      case 'alerts':
        return {
          icon: 'flash-outline' as const,
          iconColor: '#F59E0B',
          bgCircle: isDark ? 'rgba(245, 158, 11, 0.15)' : '#FFFBEB',
          title: 'Aucune alerte active',
          subtitle: 'Aucune coupure ou alerte de service signalée pour le moment.',
          btnText: 'Afficher tout le flux',
        };
      case 'offers_reviews':
        return {
          icon: 'pricetag-outline' as const,
          iconColor: '#8B5CF6',
          bgCircle: isDark ? 'rgba(139, 92, 246, 0.15)' : '#F5F3FF',
          title: 'Aucun bon plan actif',
          subtitle: 'Les promotions exclusives, soirées et nouveaux avis apparaîtront ici.',
          btnText: 'Afficher tout le flux',
        };
      case 'management':
        return {
          icon: 'shield-checkmark-outline' as const,
          iconColor: '#0284C7',
          bgCircle: isDark ? 'rgba(2, 132, 199, 0.15)' : '#F0F9FF',
          title: 'Gestion établissement à jour',
          subtitle: 'Aucune demande d\'approbation ou alerte administrative en attente.',
          btnText: 'Afficher tout le flux',
        };
      default:
        return {
          icon: 'notifications-off-outline' as const,
          iconColor: theme.primary,
          bgCircle: isDark ? 'rgba(56, 189, 248, 0.12)' : '#F0F9FF',
          title: t('noNotifications') || 'Aucune notification',
          subtitle:
            t('noNotificationsSubtitle') ||
            'Vous serez prévenu dès qu\'un nouvel événement, une offre ou un message vous concerne.',
          btnText: null,
        };
    }
  };

  const config = getConfig();
  const premiumShadow = getPremiumCardShadow(isDark);

  return (
    <View
      style={[
        styles.card,
        premiumShadow,
        {
          backgroundColor: theme.cardBg,
          borderColor: premiumShadow.borderColor || theme.cardBorder,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: config.bgCircle }]}>
        <Ionicons name={config.icon} size={36} color={config.iconColor} />
      </View>

      <Text style={[styles.title, { color: theme.textMain }]}>
        {config.title}
      </Text>

      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        {config.subtitle}
      </Text>

      {Boolean(config.btnText && onResetFilter) && (
        <TouchableOpacity
          style={[styles.resetBtn, { backgroundColor: theme.primary }]}
          onPress={onResetFilter}
          activeOpacity={0.8}
        >
          <Ionicons name="layers-outline" size={15} color="#FFFFFF" />
          <Text style={styles.resetBtnText}>{config.btnText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: 24,
    borderRadius: 22,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 280,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
  },
});

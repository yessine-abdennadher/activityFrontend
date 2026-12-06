import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../theme/theme';
import { AppNotification } from '../../services/notificationService';
import { useTranslation } from '../../hooks/useTranslation';
import { getPremiumCardShadow } from '../../utils/partnerTierTheme';

interface NotificationCardProps {
  notification: AppNotification;
  theme: ThemeColors;
  isDark: boolean;
  onCtaPress: (notif: AppNotification) => void;
  onToggleRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  theme,
  isDark,
  onCtaPress,
  onToggleRead,
  onDelete,
}) => {
  const { t } = useTranslation();
  const iconName = (notification.icon || 'notifications-outline') as keyof typeof Ionicons.glyphMap;
  const ctaIconName = notification.ctaIcon
    ? (notification.ctaIcon as keyof typeof Ionicons.glyphMap)
    : undefined;

  const handlePress = () => {
    onCtaPress(notification);
  };

  const premiumShadow = getPremiumCardShadow(isDark);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        premiumShadow,
        {
          backgroundColor: notification.read
            ? theme.cardBg
            : isDark
            ? 'rgba(56, 189, 248, 0.08)'
            : '#F8FBFF',
          borderColor: notification.read
            ? premiumShadow.borderColor || theme.cardBorder
            : isDark
            ? 'rgba(56, 189, 248, 0.35)'
            : 'rgba(2, 132, 199, 0.28)',
          borderWidth: 1,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.88}
    >
      {/* ── Ligne Supérieure : Icône + Métadonnées + Horodatage & Actions ── */}
      <View style={styles.topRow}>
        {/* Icône thématique */}
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: notification.color + '18',
              borderColor: notification.color + '35',
            },
          ]}
        >
          <Ionicons name={iconName} size={19} color={notification.color} />
        </View>

        {/* Contenu méta : Catégorie & Titre */}
        <View style={styles.headerInfo}>
          <View style={styles.metaRow}>
            {Boolean(notification.badgeLabel) && (
              <View
                style={[
                  styles.categoryPill,
                  { backgroundColor: notification.color + '18' },
                ]}
              >
                <Text style={[styles.categoryPillText, { color: notification.color }]}>
                  {notification.badgeLabel}
                </Text>
              </View>
            )}

            <Text style={[styles.timeText, { color: theme.textMuted }]}>
              {notification.time || t('notifRecently')}
            </Text>

            {!notification.read && (
              <View style={styles.unreadDotContainer}>
                <View style={[styles.liveDot, { backgroundColor: theme.primary }]} />
                <Text style={[styles.newBadgeText, { color: theme.primary }]}>
                  {t('notifNew')}
                </Text>
              </View>
            )}
          </View>

          <Text
            style={[
              styles.title,
              { color: theme.textMain },
              !notification.read && styles.titleUnread,
            ]}
            numberOfLines={2}
          >
            {notification.title}
          </Text>
        </View>

        {/* Actions rapides : Marquer comme lu + Supprimer */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {!notification.read && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onToggleRead(notification.id);
              }}
              style={styles.deleteBtn}
              accessibilityLabel={t('markAllRead') || 'Marquer comme lu'}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
              activeOpacity={0.6}
            >
              <Ionicons name="checkmark-done-outline" size={16} color={theme.primary} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            style={styles.deleteBtn}
            accessibilityLabel={t('notifDelete')}
            hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
            activeOpacity={0.6}
          >
            <Ionicons name="close" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Corps du message ── */}
      <Text
        style={[styles.description, { color: isDark ? '#CBD5E1' : '#475569' }]}
        numberOfLines={3}
      >
        {notification.description}
      </Text>

      {/* ── Pied de carte : CTA principal interactif ── */}
      {Boolean(notification.ctaText) && (
        <View
          style={[
            styles.footerRow,
            { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' },
          ]}
        >
          <View style={[styles.primaryCtaPill, { backgroundColor: theme.primary + '18' }]}>
            {Boolean(ctaIconName) && (
              <Ionicons name={ctaIconName!} size={13} color={theme.primary} />
            )}
            <Text style={[styles.primaryCtaText, { color: theme.primary }]}>
              {notification.ctaText}
            </Text>
            <Ionicons name="arrow-forward" size={13} color={theme.primary} />
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  headerInfo: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  categoryPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryPillText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.2,
  },
  timeText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  unreadDotContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  newBadgeText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
  },
  title: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    lineHeight: 19,
  },
  titleUnread: {
    fontFamily: 'Outfit_800ExtraBold',
  },
  deleteBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
    marginTop: 2,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: 'Inter_400Regular',
    marginTop: 8,
    marginLeft: 50, // Aligné sous le texte du titre
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  primaryCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  primaryCtaText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
  },
});

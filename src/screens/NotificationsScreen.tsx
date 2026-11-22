import React, { useState, useMemo } from 'react';
import { StyleSheet, View, ScrollView, RefreshControl, Text } from 'react-native';
import { usePreferences } from '../context/AppPreferencesContext';
import { useTranslation } from '../hooks/useTranslation';
import { useNotifications } from '../context/NotificationContext';
import { AuthUser, Activity } from '../types';
import { AppNotification } from '../services/notificationService';
import { getActivityById } from '../services/activityService';
import { NotificationHeader } from '../components/notifications/NotificationHeader';
import {
  NotificationFilterChips,
  NotificationCategory,
  FilterChipItem,
} from '../components/notifications/NotificationFilterChips';
import { NotificationCard } from '../components/notifications/NotificationCard';
import { NotificationEmptyState } from '../components/notifications/NotificationEmptyState';
import { NotificationSkeleton } from '../components/notifications/NotificationSkeleton';

interface NotificationsScreenProps {
  currentUser: AuthUser | null;
  activities: Activity[];
  onSelectActivity: (activity: Activity) => void;
  onOpenPartnerDashboard?: () => void;
  onOpenAdminDashboard?: () => void;
}

/**
 * Calcule un texte d'horodatage relatif élégant si non fourni
 */
function getRelativeTime(createdAt?: string, fallbackTime?: string): string {
  if (fallbackTime) return fallbackTime;
  if (!createdAt) return 'Récemment';

  const createdTime = new Date(createdAt).getTime();
  if (isNaN(createdTime)) return 'Récemment';

  const diffMs = Date.now() - createdTime;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 2) return "À l'instant";
  if (diffMins < 60) return `Il y a ${diffMins} min`;
  if (diffHours < 24) return `Il y a ${diffHours}h`;
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays}j`;
  return new Date(createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  currentUser,
  activities,
  onSelectActivity,
  onOpenPartnerDashboard,
  onOpenAdminDashboard,
}) => {
  const { theme, isDark } = usePreferences();
  const { t } = useTranslation();
  const role = currentUser?.role || 'user';

  // Consommation du contexte global réactif des notifications
  const {
    notifications,
    unreadCount,
    isLoading,
    isRefreshing,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotificationItem,
  } = useNotifications();

  const [activeFilter, setActiveFilter] = useState<NotificationCategory>('all');

  // Filtrage selon le Chip actif
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      if (activeFilter === 'unread') return !notif.read;
      if (activeFilter === 'alerts') return notif.category === 'alerts';
      if (activeFilter === 'offers_reviews') return notif.category === 'offers_reviews';
      if (activeFilter === 'management') return notif.category === 'management';
      return true;
    });
  }, [notifications, activeFilter]);

  // Groupement temporel des notifications filtrées (Aujourd'hui, Cette semaine, Plus tôt)
  const groupedSections = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const oneWeekAgo = startOfToday - 7 * 24 * 60 * 60 * 1000;

    const todayList: AppNotification[] = [];
    const thisWeekList: AppNotification[] = [];
    const earlierList: AppNotification[] = [];

    for (const item of filteredNotifications) {
      const enrichedItem: AppNotification = {
        ...item,
        time: getRelativeTime(item.createdAt, item.time),
      };

      const itemDate = item.createdAt ? new Date(item.createdAt).getTime() : 0;
      if (itemDate >= startOfToday) {
        todayList.push(enrichedItem);
      } else if (itemDate >= oneWeekAgo) {
        thisWeekList.push(enrichedItem);
      } else {
        earlierList.push(enrichedItem);
      }
    }

    const sections: { key: string; label: string; data: AppNotification[] }[] = [];
    if (todayList.length > 0) {
      sections.push({ key: 'today', label: "Aujourd'hui", data: todayList });
    }
    if (thisWeekList.length > 0) {
      sections.push({ key: 'week', label: 'Cette semaine', data: thisWeekList });
    }
    if (earlierList.length > 0) {
      sections.push({ key: 'earlier', label: 'Plus tôt', data: earlierList });
    }

    if (sections.length === 0 && filteredNotifications.length > 0) {
      sections.push({
        key: 'all_items',
        label: 'Toutes les alertes',
        data: filteredNotifications.map((n) => ({
          ...n,
          time: getRelativeTime(n.createdAt, n.time),
        })),
      });
    }

    return sections;
  }, [filteredNotifications]);

  // Action rapide CTA direct avec récupération résiliente de l'activité
  const handleCtaPress = async (notif: AppNotification) => {
    if (!notif.read) {
      markAsRead(notif.id);
    }

    // Si la notification est liée à un établissement / activité (campagne partenaire, soirée, promo)
    if (notif.activityId) {
      let target = activities.find((a) => a.id === notif.activityId);
      if (!target) {
        try {
          target = (await getActivityById(notif.activityId)) || undefined;
        } catch (err) {
          console.warn('[NotificationsScreen] Impossible de récupérer l\'activité ciblée:', err);
        }
      }

      if (target) {
        onSelectActivity(target);
        return;
      }
    }

    if (notif.actionType === 'partner_dashboard' && onOpenPartnerDashboard) {
      onOpenPartnerDashboard();
    } else if (notif.actionType === 'admin_dashboard' && onOpenAdminDashboard) {
      onOpenAdminDashboard();
    }
  };

  // Configuration des chips de filtrage
  const filterChips = useMemo<FilterChipItem[]>(() => {
    const list: FilterChipItem[] = [
      {
        key: 'all',
        label: t('filterAll'),
        icon: 'layers-outline',
      },
      {
        key: 'unread',
        label: t('filterUnread'),
        icon: 'mail-unread-outline',
        badge: unreadCount,
      },
      {
        key: 'alerts',
        label: t('filterAlerts'),
        icon: 'flash-outline',
      },
      {
        key: 'offers_reviews',
        label: t('filterOffersReviews'),
        icon: 'star-outline',
      },
    ];

    if (role === 'partner' || role === 'admin') {
      list.push({
        key: 'management',
        label: t('filterManagement'),
        icon: 'shield-outline',
      });
    }

    return list;
  }, [t, role, unreadCount]);

  const headerTitle = t('notifications');
  const headerSubtitle =
    role === 'admin'
      ? t('notificationsSubtitleAdmin')
      : role === 'partner'
      ? t('notificationsSubtitlePartner')
      : t('notificationsSubtitleUser');

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refreshNotifications}
          colors={[theme.primary]}
          tintColor={theme.primary}
        />
      }
    >
      <View style={styles.container}>
        {/* ── 1. En-tête modulaire ────────────────────────────────────────── */}
        <NotificationHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          unreadCount={unreadCount}
          theme={theme}
          isDark={isDark}
          onMarkAllRead={markAllAsRead}
        />

        {/* ── 2. Chips de filtrage horizontaux ────────────────────────────── */}
        <NotificationFilterChips
          chips={filterChips}
          activeFilter={activeFilter}
          theme={theme}
          isDark={isDark}
          onSelectFilter={setActiveFilter}
        />

        {/* ── 3. Contenu de la liste ───────────────────────────────────────── */}
        {isLoading && !isRefreshing ? (
          <NotificationSkeleton theme={theme} isDark={isDark} />
        ) : filteredNotifications.length === 0 ? (
          <NotificationEmptyState
            theme={theme}
            isDark={isDark}
            activeFilter={activeFilter}
            onResetFilter={() => setActiveFilter('all')}
          />
        ) : (
          <View style={styles.sectionsContainer}>
            {groupedSections.map((section) => (
              <View key={section.key} style={styles.sectionBlock}>
                {groupedSections.length > 1 && (
                  <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionHeaderText, { color: theme.textMuted }]}>
                      {section.label.toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.sectionHeaderLine,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' },
                      ]}
                    />
                  </View>
                )}

                <View style={styles.notifsList}>
                  {section.data.map((notif) => (
                    <NotificationCard
                      key={notif.id}
                      notification={notif}
                      theme={theme}
                      isDark={isDark}
                      onCtaPress={handleCtaPress}
                      onToggleRead={markAsRead}
                      onDelete={deleteNotificationItem}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 110,
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionsContainer: {
    gap: 18,
    marginTop: 4,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  sectionHeaderText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.8,
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
  },
  notifsList: {
    gap: 10,
  },
});

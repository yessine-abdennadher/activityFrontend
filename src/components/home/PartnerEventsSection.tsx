import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import { EventCard } from './EventCard';
import { EventDetailModal } from './EventDetailModal';
import type { Activity, ActivityEvent } from '../../types';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerEventsSectionProps {
  activities: Activity[];
  onSelectActivity: (activity: Activity) => void;
  theme?: ThemeColors;
}

export const PartnerEventsSection: React.FC<PartnerEventsSectionProps> = ({
  activities,
  onSelectActivity,
  theme: customTheme,
}) => {
  const { theme: ctxTheme, t } = usePreferences();
  const theme = customTheme || ctxTheme;

  // État de sélection d'un événement pour afficher l'interface de détail
  const [selectedEventData, setSelectedEventData] = useState<{
    activity: Activity;
    event: ActivityEvent;
  } | null>(null);

  // PRO-06 : afficher TOUS les événements actifs et non expirés (triés chronologiquement)
  const nowTime = Date.now();
  const displayItems = React.useMemo(() => {
    const items: { activity: Activity; event: ActivityEvent; key: string; sortTs: number }[] = [];
    for (const act of activities) {
      if (!act.events || act.events.length === 0) continue;
      act.events.forEach((evt, idx) => {
        if (evt.isArchived) return;
        if (evt.status && ['draft', 'cancelled', 'ended'].includes(evt.status)) return;
        if (evt.endDate && new Date(evt.endDate).getTime() < nowTime) return;
        const sortTs = evt.startDate ? new Date(evt.startDate).getTime() : Number.MAX_SAFE_INTEGER;
        items.push({
          activity: act,
          event: evt,
          key: `event-${act.id}-${evt.id || (evt as any)._id || idx}`,
          sortTs: Number.isNaN(sortTs) ? Number.MAX_SAFE_INTEGER : sortTs,
        });
      });
    }
    return items.sort((a, b) => a.sortTs - b.sortTs);
  }, [activities, nowTime]);

  // Aucun événement fictif : si la base ne contient aucun événement actif, masquer la section.
  if (displayItems.length === 0) return null;

  return (
    <View style={styles.container}>
      {/* En-tête de section */}
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={styles.iconBadge}>
            <Ionicons name="musical-notes" size={16} color="#A855F7" />
          </View>
          <View>
            <Text style={[styles.sectionTitle, { color: theme.textMain }]}>
              {t('eventsSectionTitle')}
            </Text>
            <Text style={[styles.sectionSubtitle, { color: theme.textMuted }]}>
              {t('eventsSectionSubtitle')}
            </Text>
          </View>
        </View>
      </View>

      {/* Carrousel horizontal des cartes événements (Taille compacte équivalente à ActivityCard) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {displayItems.map(({ activity: act, event, key }) => (
          <EventCard
            key={key}
            activity={act}
            event={event}
            onPress={(activity, selectedEvent) =>
              setSelectedEventData({ activity, event: selectedEvent })
            }
            theme={theme}
          />
        ))}
      </ScrollView>

      {/* Interface Détail de l'Événement (Modal avec image, description, et lien restaurant) */}
      <EventDetailModal
        visible={selectedEventData !== null}
        activity={selectedEventData?.activity || null}
        event={selectedEventData?.event || null}
        onClose={() => setSelectedEventData(null)}
        onViewEstablishment={(activity) => {
          setSelectedEventData(null);
          onSelectActivity(activity);
        }}
        theme={theme}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  scrollList: {
    paddingHorizontal: 20,
    gap: 12,
  },
});

export default PartnerEventsSection;

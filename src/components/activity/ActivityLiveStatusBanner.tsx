import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../hooks/useTranslation';
import type { ActivityLiveSummary } from '../../services/liveService';
import type { ThemeColors } from '../../theme/theme';

export interface ActivityLiveStatusBannerProps {
  live: ActivityLiveSummary | null;
  theme: ThemeColors;
  isDark: boolean;
  language?: string;
  onPressReport: () => void;
}

function getLatestConfirmedTime(live: ActivityLiveSummary): string | null {
  const candidates = [
    live.verification?.lastPartnerConfirmationAt,
    live.liveStatus.opening.confirmed ? live.liveStatus.opening.updatedAt : null,
    live.liveStatus.availability.confirmed ? live.liveStatus.availability.updatedAt : null,
    live.liveStatus.power.confirmed ? live.liveStatus.power.updatedAt : null,
    live.liveStatus.airConditioning.confirmed ? live.liveStatus.airConditioning.updatedAt : null,
  ].filter(Boolean) as string[];

  if (candidates.length === 0) return null;
  let latestMs = 0;
  for (const iso of candidates) {
    const ms = new Date(iso).getTime();
    if (Number.isFinite(ms) && ms > latestMs) latestMs = ms;
  }
  if (!latestMs) return null;
  return new Date(latestMs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const ActivityLiveStatusBanner: React.FC<ActivityLiveStatusBannerProps> = ({
  live,
  theme,
  isDark,
  language: propLanguage,
  onPressReport,
}) => {
  const { t, language: ctxLanguage } = useTranslation();

  if (!live) return null;

  const isRTL = (propLanguage || ctxLanguage) === 'ar';

  const { opening, availability, power, airConditioning } = live.liveStatus;
  const chips: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [];

  if (opening.confirmed && opening.status === 'open') {
    chips.push({ key: 'open', label: t('winLiveOpenConfirmed'), icon: 'checkmark-circle', color: '#10B981' });
  } else if (opening.confirmed && opening.status === 'closed') {
    chips.push({ key: 'closed', label: t('winLiveClosedConfirmed'), icon: 'close-circle', color: '#EF4444' });
  }

  if (availability.confirmed && availability.status === 'available') {
    chips.push({ key: 'avail', label: t('winLiveAvailable'), icon: 'people', color: '#0284C7' });
  } else if (availability.confirmed && availability.status === 'busy') {
    chips.push({ key: 'busy', label: t('winLiveBusy'), icon: 'time', color: '#F59E0B' });
  } else if (availability.confirmed && availability.status === 'full') {
    chips.push({ key: 'full', label: t('winLiveFull'), icon: 'alert-circle', color: '#D97706' });
  }

  if (power.confirmed && power.status === 'on') {
    chips.push({ key: 'power_on', label: t('winLivePowerOn'), icon: 'flash', color: '#10B981' });
  } else if (power.confirmed && power.status === 'off') {
    chips.push({ key: 'power_off', label: t('winLivePowerOff'), icon: 'flash-off', color: '#EF4444' });
  }

  if (airConditioning.confirmed && airConditioning.status === 'on') {
    chips.push({ key: 'ac_on', label: t('winLiveAcOn'), icon: 'snow', color: '#38BDF8' });
  } else if (airConditioning.confirmed && airConditioning.status === 'off') {
    chips.push({ key: 'ac_off', label: t('winLiveAcOff'), icon: 'snow-outline', color: '#64748B' });
  }

  const latestTime = getLatestConfirmedTime(live);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={[styles.topRow, isRTL && styles.rowReverse]}>
        <View style={[styles.headerLeft, isRTL && styles.rowReverse]}>
          <Ionicons name="radio" size={14} color="#10B981" />
          <Text style={[styles.heading, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}>
            {t('winLiveReliability')} {live.reliabilityScore}/100
          </Text>
        </View>
        <TouchableOpacity style={[styles.reportBtn, isRTL && styles.rowReverse]} onPress={onPressReport} activeOpacity={0.8}>
          <Ionicons name="flag-outline" size={13} color="#D97706" />
          <Text style={styles.reportBtnText}>{t('winLiveReportBtn')}</Text>
        </TouchableOpacity>
      </View>

      {chips.length > 0 ? (
        <View style={[styles.chipsRow, isRTL && styles.rowReverse]}>
          {chips.map((chip) => (
            <View
              key={chip.key}
              style={[
                styles.chip,
                isRTL && styles.rowReverse,
                { borderColor: `${chip.color}55`, backgroundColor: `${chip.color}18` },
              ]}
            >
              <Ionicons name={chip.icon} size={13} color={chip.color} />
              <Text style={[styles.chipText, { color: chip.color }]}>{chip.label}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.unconfirmedText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t('winLiveUnconfirmed')}
        </Text>
      )}

      {latestTime ? (
        <Text style={[styles.timestampText, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {t('winLiveLastConfirmed')} {latestTime}
        </Text>
      ) : null}

      {live.communityAlerts.length > 0 ? (
        <View style={[styles.alertRow, isRTL && styles.rowReverse]}>
          <Ionicons name="warning-outline" size={14} color="#D97706" />
          <Text style={[styles.alertText, { textAlign: isRTL ? 'right' : 'left' }]}>
            {live.communityAlerts.length} {t('winLiveCommunityAlerts')}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  heading: {
    fontSize: 12,
    fontWeight: '800',
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },
  reportBtnText: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  unconfirmedText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timestampText: {
    fontSize: 11,
    fontWeight: '600',
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  alertText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
});

export default ActivityLiveStatusBanner;

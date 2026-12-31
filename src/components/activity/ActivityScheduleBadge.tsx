import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS } from '../../theme/colors';
import type { ThemeColors } from '../../theme/theme';

interface ActivityScheduleBadgeProps {
  openingTime?: string;
  closingTime?: string;
  openDays?: string[];
  isDark: boolean;
  language: string;
  variant?: 'pill' | 'detail';
  theme?: ThemeColors;
  /** Optional WIN LIVE confirmed status takes priority over theoretical hours. */
  liveOpeningStatus?: 'open' | 'closed' | 'unknown' | null;
}

function parseMinutes(hhmm?: string): number | null {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function isOpenNow(openingTime?: string, closingTime?: string): boolean | null {
  const start = parseMinutes(openingTime);
  const end = parseMinutes(closingTime);
  if (start === null || end === null) return null;

  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();

  if (end > start) {
    return current >= start && current < end;
  }
  // Overnight venue (e.g. 18:00 - 02:00)
  return current >= start || current < end;
}

export const ActivityScheduleBadge: React.FC<ActivityScheduleBadgeProps> = ({
  openingTime,
  closingTime,
  openDays,
  isDark,
  variant = 'pill',
  theme,
  liveOpeningStatus,
}) => {
  const { t } = useTranslation();

  const hasHours = Boolean(openingTime && closingTime);
  const theoreticalOpen = hasHours ? isOpenNow(openingTime, closingTime) : null;
  const isOpen: boolean | null =
    liveOpeningStatus === 'open'
      ? true
      : liveOpeningStatus === 'closed'
      ? false
      : theoreticalOpen;

  const statusColor =
    isOpen === true
      ? WIN_COLORS.success
      : isOpen === false
      ? WIN_COLORS.danger
      : theme?.textMuted || WIN_COLORS.slate500;

  const statusBg =
    isOpen === true
      ? isDark
        ? 'rgba(16, 185, 129, 0.16)'
        : 'rgba(16, 185, 129, 0.10)'
      : isOpen === false
      ? isDark
        ? 'rgba(239, 68, 68, 0.16)'
        : 'rgba(239, 68, 68, 0.10)'
      : isDark
      ? WIN_COLORS.darkSurface
      : WIN_COLORS.slate100;

  const statusLabel =
    isOpen === true
      ? t('scheduleOpen')
      : isOpen === false
      ? t('scheduleClosed')
      : t('scheduleUnknown');

  const secondaryText =
    isOpen === true && closingTime
      ? t('scheduleClosesAt').replace('{{time}}', closingTime)
      : isOpen === false && openingTime
      ? t('scheduleOpensAt').replace('{{time}}', openingTime)
      : hasHours
      ? `${openingTime} - ${closingTime}`
      : null;

  if (variant === 'detail') {
    if (!hasHours && (!openDays || openDays.length === 0) && isOpen === null) {
      return null;
    }
    return (
      <View
        style={[
          styles.detailCard,
          {
            backgroundColor: theme?.cardBg || (isDark ? WIN_COLORS.darkCard : WIN_COLORS.white),
            borderColor: theme?.cardBorder || (isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200),
          },
        ]}
      >
        <View style={styles.detailHeader}>
          <View style={styles.detailTitleRow}>
            <Ionicons name="time-outline" size={18} color={theme?.primary || WIN_COLORS.blue} />
            <Text style={[styles.detailTitle, { color: theme?.textMain || (isDark ? '#FFFFFF' : '#0F172A') }]}>
              {t('scheduleTitle')}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>

        {hasHours && (
          <Text style={[styles.detailHours, { color: theme?.textMain || (isDark ? '#FFFFFF' : '#0F172A') }]}>
            {openingTime} - {closingTime}
          </Text>
        )}

        {openDays && openDays.length > 0 && (
          <Text style={[styles.detailDays, { color: theme?.textMuted || (isDark ? '#CBD5E1' : '#64748B') }]}>
            {openDays.join(', ')}
          </Text>
        )}
      </View>
    );
  }

  // Compact single-line status pill (no heavy boxed card, no invented fallback hours)
  return (
    <View style={styles.pillRow}>
      <View style={[styles.pill, { backgroundColor: statusBg }]}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <Text style={[styles.pillStatus, { color: statusColor }]}>{statusLabel}</Text>
        {secondaryText ? (
          <Text style={[styles.pillSecondary, { color: theme?.textMuted || (isDark ? '#CBD5E1' : '#475569') }]}>
            · {secondaryText}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillStatus: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  pillSecondary: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 6,
    marginTop: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  detailHours: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  detailDays: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});

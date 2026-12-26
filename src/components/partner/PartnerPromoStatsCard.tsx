import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PromotionStatistics } from '../../services/promotionService';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerPromoStatsCardProps {
  title: string;
  statistics: PromotionStatistics;
  theme: ThemeColors;
  isDark: boolean;
}

interface MetricItem {
  key: string;
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export const PartnerPromoStatsCard: React.FC<PartnerPromoStatsCardProps> = ({
  title,
  statistics,
  theme,
  isDark,
}) => {
  const metrics: MetricItem[] = [
    {
      key: 'impressions',
      label: 'Impressions',
      value: String(statistics.impressions ?? 0),
      icon: 'eye-outline',
      color: '#3B82F6',
    },
    {
      key: 'views',
      label: 'Consultations',
      value: String(statistics.views ?? 0),
      icon: 'open-outline',
      color: '#6366F1',
    },
    {
      key: 'claimed',
      label: 'Réclamées',
      value: String(statistics.claimed ?? 0),
      icon: 'ticket-outline',
      color: '#F59E0B',
    },
    {
      key: 'redeemed',
      label: 'Utilisées',
      value: String(statistics.redeemed ?? 0),
      icon: 'checkmark-circle-outline',
      color: '#10B981',
    },
    {
      key: 'rate',
      label: 'Taux utilisation',
      value: `${Number(statistics.redemptionRate ?? 0).toFixed(1)} %`,
      icon: 'trending-up-outline',
      color: '#8B5CF6',
    },
    {
      key: 'revenue',
      label: 'Revenus déclarés',
      value: `${Number(statistics.declaredRevenue ?? 0).toFixed(0)} DT`,
      icon: 'cash-outline',
      color: '#059669',
    },
  ];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={styles.header}>
        <Ionicons name="stats-chart" size={16} color={theme.primary} />
        <Text style={[styles.title, { color: theme.textMain }]} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {statistics.quantityLimit !== null ? (
        <Text style={[styles.stockLine, { color: theme.textMuted }]}>
          Stock restant : {statistics.remainingQuantity ?? 0} / {statistics.quantityLimit}
        </Text>
      ) : null}

      <View style={styles.grid}>
        {metrics.map((metric) => (
          <View
            key={metric.key}
            style={[
              styles.tile,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC' },
            ]}
          >
            <View style={styles.tileHeader}>
              <Ionicons name={metric.icon} size={14} color={metric.color} />
              <Text style={[styles.tileLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {metric.label}
              </Text>
            </View>
            <Text style={[styles.tileValue, { color: theme.textMain }]}>
              {metric.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  stockLine: {
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '48.5%',
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  tileValue: {
    fontSize: 17,
    fontWeight: '900',
  },
});

export default PartnerPromoStatsCard;

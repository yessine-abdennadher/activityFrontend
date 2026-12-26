import React from 'react';
import { View, Text, TouchableOpacity, Share, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { WinPlan, WinPlanStep } from '../../services/planService';
import type { ThemeColors } from '../../theme/theme';

export interface WinPlanCardProps {
  plan: WinPlan;
  theme: ThemeColors;
  isDark: boolean;
  onReplaceStep?: (stepOrder: number) => void;
  onSavePlan?: () => void;
  onSelectActivity?: (step: WinPlanStep) => void;
  saving?: boolean;
}

const TRANSPORT_LABEL: Record<string, string> = {
  walking: 'À pied',
  car: 'Voiture',
  taxi: 'Taxi',
};

export const WinPlanCard: React.FC<WinPlanCardProps> = ({
  plan,
  theme,
  isDark,
  onReplaceStep,
  onSavePlan,
  onSelectActivity,
  saving = false,
}) => {
  const handleShare = async () => {
    try {
      await Share.share({ message: plan.shareText });
    } catch {
      // Ignorer annulation
    }
  };

  const { summary } = plan;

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
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textMain }]}>
            {plan.title || `Programme WIN PLAN · ${plan.cityId}`}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {summary.stepsCount} étape{summary.stepsCount > 1 ? 's' : ''} · {summary.totalDurationMinutes} min ·{' '}
            {TRANSPORT_LABEL[plan.transportation] || plan.transportation}
          </Text>
        </View>
        <View
          style={[
            styles.budgetBadge,
            { backgroundColor: summary.withinBudget ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)' },
          ]}
        >
          <Text style={[styles.budgetValue, { color: summary.withinBudget ? '#059669' : '#DC2626' }]}>
            {summary.totalEstimatedCost} DT
          </Text>
          <Text style={[styles.budgetCap, { color: summary.withinBudget ? '#059669' : '#DC2626' }]}>
            / {plan.totalBudget} DT
          </Text>
        </View>
      </View>

      <View style={styles.stepsList}>
        {plan.steps.map((step, idx) => (
          <View key={`${step.activityId}-${step.order}`}>
            {idx > 0 ? (
              <View style={styles.legRow}>
                <Ionicons
                  name={plan.transportation === 'walking' ? 'walk-outline' : 'car-outline'}
                  size={13}
                  color={theme.textMuted}
                />
                <Text style={[styles.legText, { color: theme.textMuted }]}>
                  ~{step.travelMinutesFromPrev} min · {step.distanceKmFromPrev} km
                  {step.transportCostFromPrev > 0 ? ` · ~${step.transportCostFromPrev} DT` : ''}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.stepBox,
                { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              activeOpacity={0.85}
              onPress={() => onSelectActivity?.(step)}
            >
              <View style={styles.stepTopRow}>
                <View style={styles.orderPill}>
                  <Text style={styles.orderText}>{step.order}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepName, { color: theme.textMain }]} numberOfLines={1}>
                    {step.name}
                  </Text>
                  <Text style={[styles.stepMeta, { color: theme.textMuted }]}>
                    {step.arrivalTime}–{step.departureTime} · {step.estimatedCost} DT
                  </Text>
                </View>
                {onReplaceStep ? (
                  <TouchableOpacity
                    style={styles.replaceBtn}
                    onPress={() => onReplaceStep(step.order)}
                    accessibilityLabel="Remplacer cette étape"
                  >
                    <Ionicons name="swap-horizontal-outline" size={16} color={theme.primary} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {step.discountApplied > 0 ? (
                <View style={styles.promoRow}>
                  <Ionicons name="pricetag-outline" size={12} color="#D97706" />
                  <Text style={styles.promoText}>
                    WIN FLASH : -{step.discountApplied} DT {step.promotionTitle ? `(${step.promotionTitle})` : ''}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {summary.savingsFromPromos > 0 ? (
        <View style={styles.savingsBar}>
          <Ionicons name="sparkles-outline" size={14} color="#059669" />
          <Text style={styles.savingsText}>
            Économie totale grâce aux offres WIN FLASH : {summary.savingsFromPromos} DT
          </Text>
        </View>
      ) : null}

      {plan.warnings && plan.warnings.length > 0 ? (
        <View style={styles.warningBox}>
          <Ionicons name="warning-outline" size={14} color="#D97706" />
          <Text style={styles.warningText}>{plan.warnings[0]}</Text>
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        {onSavePlan ? (
          <TouchableOpacity
            style={[styles.primaryBtn, saving && { opacity: 0.65 }]}
            onPress={onSavePlan}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Ionicons name="bookmark-outline" size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Sauvegarder</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.secondaryBtn, { borderColor: theme.cardBorder }]}
          onPress={handleShare}
          activeOpacity={0.85}
        >
          <Ionicons name="share-social-outline" size={16} color={theme.textMain} />
          <Text style={[styles.secondaryBtnText, { color: theme.textMain }]}>Partager</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  budgetBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
  },
  budgetValue: {
    fontSize: 14,
    fontWeight: '900',
  },
  budgetCap: {
    fontSize: 10,
    fontWeight: '700',
  },
  stepsList: {
    gap: 6,
  },
  legRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 14,
    paddingVertical: 2,
  },
  legText: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  stepName: {
    fontSize: 13,
    fontWeight: '800',
  },
  stepMeta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  replaceBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 34,
  },
  promoText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  savingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    padding: 10,
    borderRadius: 10,
  },
  savingsText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: 10,
    borderRadius: 10,
  },
  warningText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});

export default WinPlanCard;

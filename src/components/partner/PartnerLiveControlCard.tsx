import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getActivityLive,
  getPartnerActivityFreshness,
  updatePartnerLiveStatus,
  verifyPartnerActivityInfo,
  type ActivityLiveSummary,
  type LiveFreshnessMissingAction,
  type PartnerLiveUpdatePayload,
} from '../../services/liveService';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerLiveControlCardProps {
  activityId: string;
  activityName: string;
  theme: ThemeColors;
  isDark: boolean;
  onCreateFlashPromo?: () => void;
}

function formatTimeHHMM(iso: string | null): string {
  if (!iso) return 'Non confirmé';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Non confirmé';
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const PartnerLiveControlCard: React.FC<PartnerLiveControlCardProps> = ({
  activityId,
  activityName,
  theme,
  isDark,
  onCreateFlashPromo,
}) => {
  const [summary, setSummary] = useState<ActivityLiveSummary | null>(null);
  const [missingActions, setMissingActions] = useState<LiveFreshnessMissingAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [live, freshness] = await Promise.all([
        getActivityLive(activityId),
        getPartnerActivityFreshness(activityId),
      ]);
      setSummary(live);
      setMissingActions(freshness.missingActions || []);
    } catch {
      // Garde l'état actuel si indisponible
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activityId) void load();
  }, [activityId]);

  const handleUpdate = async (payload: PartnerLiveUpdatePayload, label: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await updatePartnerLiveStatus(activityId, payload);
      setSummary(updated);
      setFeedback(`${label} mis à jour.`);
    } catch (err: any) {
      setFeedback(err?.message || 'Erreur de mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyAll = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await verifyPartnerActivityInfo(activityId, ['hours', 'prices', 'menu', 'contact']);
      setMissingActions(res.missingActions || []);
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              reliabilityScore: res.reliabilityScore,
              verification: res.verification,
              freshnessBreakdown: res.breakdown,
            }
          : prev
      );
      setFeedback(`Informations confirmées (${res.reliabilityScore}/100).`);
    } catch (err: any) {
      setFeedback(err?.message || 'Confirmation impossible.');
    } finally {
      setSaving(false);
    }
  };

  const opening = summary?.liveStatus.opening.status || 'unknown';
  const availability = summary?.liveStatus.availability.status || 'unknown';
  const powerOn = summary?.liveStatus.power.status === 'on';
  const acOn = summary?.liveStatus.airConditioning.status === 'on';
  const score = summary?.reliabilityScore ?? 0;
  const lastConfirm = formatTimeHHMM(summary?.verification.lastPartnerConfirmationAt || null);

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
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.liveDotRow}>
            <Ionicons name="radio" size={16} color="#10B981" />
            <Text style={[styles.title, { color: theme.textMain }]}>WIN LIVE</Text>
          </View>
          <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
            {activityName}
          </Text>
        </View>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreValue}>{score}/100</Text>
          <Text style={styles.scoreLabel}>Fiabilité</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 14 }} />
      ) : (
        <>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>Ouverture</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                opening === 'open'
                  ? styles.openActive
                  : { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              onPress={() => handleUpdate({ opening: 'open' }, 'Ouvert')}
              disabled={saving}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color={opening === 'open' ? '#FFFFFF' : '#10B981'} />
              <Text style={[styles.toggleText, { color: opening === 'open' ? '#FFFFFF' : theme.textMain }]}>
                Ouvert
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                opening === 'closed'
                  ? styles.closedActive
                  : { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              onPress={() => handleUpdate({ opening: 'closed' }, 'Fermé')}
              disabled={saving}
            >
              <Ionicons name="close-circle-outline" size={16} color={opening === 'closed' ? '#FFFFFF' : '#EF4444'} />
              <Text style={[styles.toggleText, { color: opening === 'closed' ? '#FFFFFF' : theme.textMain }]}>
                Fermé
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>Disponibilité (valable 30 min)</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                availability === 'available'
                  ? styles.availableActive
                  : { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              onPress={() => handleUpdate({ availability: 'available' }, 'Disponible')}
              disabled={saving}
            >
              <Ionicons name="people-outline" size={16} color={availability === 'available' ? '#FFFFFF' : '#0EA5E9'} />
              <Text style={[styles.toggleText, { color: availability === 'available' ? '#FFFFFF' : theme.textMain }]}>
                Disponible
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                availability === 'full'
                  ? styles.fullActive
                  : { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              onPress={() => handleUpdate({ availability: 'full' }, 'Complet')}
              disabled={saving}
            >
              <Ionicons name="alert-circle-outline" size={16} color={availability === 'full' ? '#FFFFFF' : '#F59E0B'} />
              <Text style={[styles.toggleText, { color: availability === 'full' ? '#FFFFFF' : theme.textMain }]}>
                Complet
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.switchRow, { borderColor: theme.cardBorder }]}>
            <View style={styles.switchLabelWrap}>
              <Ionicons name="snow-outline" size={16} color="#38BDF8" />
              <Text style={[styles.switchLabel, { color: theme.textMain }]}>Climatisation (2h)</Text>
            </View>
            <Switch
              value={acOn}
              disabled={saving}
              onValueChange={(next) => handleUpdate({ airConditioning: next ? 'on' : 'off' }, 'Climatisation')}
            />
          </View>

          <View style={[styles.switchRow, { borderColor: theme.cardBorder }]}>
            <View style={styles.switchLabelWrap}>
              <Ionicons name="flash-outline" size={16} color="#F59E0B" />
              <Text style={[styles.switchLabel, { color: theme.textMain }]}>Électricité (1h)</Text>
            </View>
            <Switch
              value={powerOn}
              disabled={saving}
              onValueChange={(next) => handleUpdate({ power: next ? 'on' : 'off' }, 'Électricité')}
            />
          </View>

          <Text style={[styles.metaText, { color: theme.textMuted }]}>
            Dernière confirmation : {lastConfirm}
          </Text>

          {missingActions.length > 0 ? (
            <View style={styles.missingBox}>
              {missingActions.slice(0, 2).map((act) => (
                <Text key={act.key} style={styles.missingText}>
                  +{act.points} pts : {act.label}
                </Text>
              ))}
            </View>
          ) : null}

          {feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}

          <TouchableOpacity
            style={[styles.primaryBtn, saving && { opacity: 0.65 }]}
            onPress={handleVerifyAll}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Ionicons name="shield-checkmark-outline" size={17} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Confirmer mes informations</Text>
          </TouchableOpacity>

          {onCreateFlashPromo ? (
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: theme.cardBorder }]}
              onPress={onCreateFlashPromo}
              activeOpacity={0.85}
            >
              <Ionicons name="pricetag-outline" size={16} color={theme.primary} />
              <Text style={[styles.secondaryBtnText, { color: theme.primary }]}>
                Créer une offre Flash
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  scoreBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
  },
  scoreValue: {
    color: '#059669',
    fontSize: 14,
    fontWeight: '900',
  },
  scoreLabel: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '800',
  },
  openActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  closedActive: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  availableActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  fullActive: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  switchLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  missingBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  missingText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '700',
  },
  feedbackText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});

export default PartnerLiveControlCard;

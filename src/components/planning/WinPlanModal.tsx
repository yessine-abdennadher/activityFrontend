import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { WinPlanCard } from './WinPlanCard';
import {
  generateWinPlan,
  replaceWinPlanStep,
  saveWinPlan,
  type PlanTransportation,
  type WinPlan,
} from '../../services/planService';
import type { ThemeColors } from '../../theme/theme';

export interface WinPlanModalProps {
  visible: boolean;
  defaultCity?: string;
  defaultBudget?: number;
  defaultGroupSize?: number;
  preferences?: string[];
  theme: ThemeColors;
  isDark: boolean;
  onClose: () => void;
}

const TRANSPORT_OPTIONS: { key: PlanTransportation; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'walking', label: 'À pied', icon: 'walk-outline' },
  { key: 'car', label: 'Voiture', icon: 'car-outline' },
  { key: 'taxi', label: 'Taxi', icon: 'navigate-outline' },
];

export const WinPlanModal: React.FC<WinPlanModalProps> = ({
  visible,
  defaultCity = '',
  defaultBudget = 60,
  defaultGroupSize = 2,
  preferences = [],
  theme,
  isDark,
  onClose,
}) => {
  const [cityId, setCityId] = useState(defaultCity);
  const [totalBudget, setTotalBudget] = useState(String(defaultBudget));
  const [groupSize, setGroupSize] = useState(String(defaultGroupSize));
  const [startAt, setStartAt] = useState('18:30');
  const [availableMinutes, setAvailableMinutes] = useState('180');
  const [transportation, setTransportation] = useState<PlanTransportation>('taxi');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<WinPlan | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await generateWinPlan({
        cityId: cityId.trim(),
        totalBudget: Number(totalBudget) || 60,
        groupSize: Math.max(1, Number.parseInt(groupSize, 10) || 1),
        startAt: startAt.trim() || '18:30',
        availableMinutes: Math.max(60, Number.parseInt(availableMinutes, 10) || 180),
        transportation,
        preferences,
      });
      setPlan(next);
    } catch (err: any) {
      setError(err?.message || 'Impossible de générer le programme.');
    } finally {
      setLoading(false);
    }
  };

  const handleReplaceStep = async (stepOrder: number) => {
    if (!plan) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await replaceWinPlanStep(plan, stepOrder);
      setPlan(updated);
    } catch (err: any) {
      setError(err?.message || 'Impossible de remplacer cette étape.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!plan) return;
    setSaving(true);
    setError(null);
    try {
      await saveWinPlan(plan);
      Alert.alert('Programme sauvegardé', 'Votre programme WIN PLAN a bien été enregistré.');
    } catch (err: any) {
      setError(err?.message || 'Connectez-vous pour sauvegarder ce programme.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollableModal
      visible={visible}
      onClose={onClose}
      title="WIN PLAN"
      subtitle="Créez un programme complet respectant votre budget et vos horaires"
      height="90%"
      theme={theme}
      contentContainerStyle={styles.container}
    >
      <View style={styles.row}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Ville</Text>
          <TextInput
            value={cityId}
            onChangeText={setCityId}
            placeholder="Ex: Tunis, Sfax..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder, color: theme.textMain },
            ]}
          />
        </View>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Budget (DT)</Text>
          <TextInput
            value={totalBudget}
            onChangeText={setTotalBudget}
            keyboardType="decimal-pad"
            style={[
              styles.input,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder, color: theme.textMain },
            ]}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Personnes</Text>
          <TextInput
            value={groupSize}
            onChangeText={setGroupSize}
            keyboardType="number-pad"
            style={[
              styles.input,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder, color: theme.textMain },
            ]}
          />
        </View>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Départ (HH:mm)</Text>
          <TextInput
            value={startAt}
            onChangeText={setStartAt}
            placeholder="18:30"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder, color: theme.textMain },
            ]}
          />
        </View>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Durée (min)</Text>
          <TextInput
            value={availableMinutes}
            onChangeText={setAvailableMinutes}
            keyboardType="number-pad"
            style={[
              styles.input,
              { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder, color: theme.textMain },
            ]}
          />
        </View>
      </View>

      <View style={styles.transportRow}>
        {TRANSPORT_OPTIONS.map((opt) => {
          const active = transportation === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.transportBtn,
                active
                  ? { backgroundColor: '#2563EB', borderColor: '#2563EB' }
                  : { backgroundColor: isDark ? '#0F172A' : '#F8FAFC', borderColor: theme.cardBorder },
              ]}
              onPress={() => setTransportation(opt.key)}
            >
              <Ionicons name={opt.icon} size={15} color={active ? '#FFFFFF' : theme.textMuted} />
              <Text style={[styles.transportText, { color: active ? '#FFFFFF' : theme.textMain }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.generateBtn, loading && { opacity: 0.65 }]}
        onPress={handleGenerate}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="sparkles-outline" size={17} color="#FFFFFF" />
        )}
        <Text style={styles.generateBtnText}>
          {loading ? 'Optimisation en cours...' : 'Générer mon programme'}
        </Text>
      </TouchableOpacity>

      {plan ? (
        <WinPlanCard
          plan={plan}
          theme={theme}
          isDark={isDark}
          onReplaceStep={handleReplaceStep}
          onSavePlan={handleSave}
          saving={saving}
        />
      ) : null}
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingBottom: 32,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  field: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
  },
  transportRow: {
    flexDirection: 'row',
    gap: 8,
  },
  transportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  transportText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 12,
  },
  generateBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

export default WinPlanModal;

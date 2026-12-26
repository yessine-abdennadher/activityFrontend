import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { submitActivityReport, type CommunityReportType } from '../../services/liveService';
import type { ThemeColors } from '../../theme/theme';

export interface ActivityReportModalProps {
  visible: boolean;
  activityId: string;
  activityName: string;
  theme: ThemeColors;
  isDark: boolean;
  onClose: () => void;
  onSubmitted?: (reportType: CommunityReportType) => void;
}

const REPORT_OPTIONS: {
  type: CommunityReportType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { type: 'closed', label: 'Établissement fermé', icon: 'close-circle-outline' },
  { type: 'wrong_price', label: 'Prix incorrect', icon: 'cash-outline' },
  { type: 'promo_unavailable', label: 'Promotion indisponible', icon: 'pricetag-outline' },
  { type: 'wrong_hours', label: 'Horaires incorrects', icon: 'time-outline' },
  { type: 'wrong_contact', label: 'Contact incorrect', icon: 'call-outline' },
  { type: 'ac_unavailable', label: 'Climatisation indisponible', icon: 'snow-outline' },
  { type: 'power_issue', label: 'Problème électrique', icon: 'flash-outline' },
];

export const ActivityReportModal: React.FC<ActivityReportModalProps> = ({
  visible,
  activityId,
  activityName,
  theme,
  isDark,
  onClose,
  onSubmitted,
}) => {
  const [selectedType, setSelectedType] = useState<CommunityReportType | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSend = async () => {
    if (!selectedType) {
      setError('Veuillez choisir un motif de signalement.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitActivityReport(activityId, selectedType, note);
      setSuccess(true);
      onSubmitted?.(selectedType);
      setTimeout(() => {
        setSuccess(false);
        setSelectedType(null);
        setNote('');
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err?.message || "Impossible d'envoyer votre signalement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollableModal
      visible={visible}
      onClose={onClose}
      title="Signaler une information"
      subtitle={activityName}
      height="82%"
      theme={theme}
      contentContainerStyle={styles.container}
    >
      <View style={styles.optionsList}>
        {REPORT_OPTIONS.map((opt) => {
          const active = selectedType === opt.type;
          return (
            <TouchableOpacity
              key={opt.type}
              style={[
                styles.optionRow,
                {
                  backgroundColor: active
                    ? 'rgba(245, 158, 11, 0.14)'
                    : isDark
                      ? '#0F172A'
                      : '#F8FAFC',
                  borderColor: active ? '#D97706' : theme.cardBorder,
                },
              ]}
              onPress={() => {
                setSelectedType(opt.type);
                setError(null);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name={opt.icon} size={18} color={active ? '#D97706' : theme.textMuted} />
              <Text style={[styles.optionLabel, { color: theme.textMain }]}>{opt.label}</Text>
              {active ? <Ionicons name="checkmark-circle" size={18} color="#D97706" /> : null}
            </TouchableOpacity>
          );
        })}
      </View>

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Précision optionnelle (max 240 caractères)"
        placeholderTextColor={theme.textMuted}
        maxLength={240}
        multiline
        style={[
          styles.noteInput,
          {
            backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
            borderColor: theme.cardBorder,
            color: theme.textMain,
          },
        ]}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {success ? <Text style={styles.successText}>Merci, votre signalement a été transmis au partenaire.</Text> : null}

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
        onPress={handleSend}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="send-outline" size={16} color="#FFFFFF" />
        )}
        <Text style={styles.submitBtnText}>
          {submitting ? 'Envoi...' : 'Envoyer le signalement'}
        </Text>
      </TouchableOpacity>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingBottom: 28,
  },
  optionsList: {
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 74,
    textAlignVertical: 'top',
    fontSize: 13,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  successText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D97706',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

export default ActivityReportModal;

import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { updatePartnerLiveStatus } from '../../services/liveService';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS } from '../../theme/colors';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerPowerConfirmModalProps {
  visible: boolean;
  activityId: string;
  activityName: string;
  suggestedStatus: 'on' | 'off';
  overrideCount: number;
  onClose: () => void;
  onConfirmed?: (status: 'on' | 'off') => void;
  theme: ThemeColors;
  isDark: boolean;
}

export const PartnerPowerConfirmModal: React.FC<PartnerPowerConfirmModalProps> = ({
  visible,
  activityId,
  activityName,
  suggestedStatus,
  overrideCount,
  onClose,
  onConfirmed,
  theme,
  isDark,
}) => {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState<'on' | 'off' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSuggestedOn = suggestedStatus === 'on';

  const handleConfirm = async (status: 'on' | 'off') => {
    setSubmitting(status);
    setError(null);
    try {
      await updatePartnerLiveStatus(activityId, { power: status });
      onConfirmed?.(status);
      onClose();
    } catch (err: any) {
      setError(err?.message || t('error'));
    } finally {
      setSubmitting(null);
    }
  };

  const bodyKey = isSuggestedOn ? 'powerConfirmBodyOn' : 'powerConfirmBodyOff';
  const bodyText = t(bodyKey)
    .replace('{{count}}', String(overrideCount || 2))
    .replace('{{venue}}', activityName);

  return (
    <ScrollableModal visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <View
          style={[
            styles.halo,
            {
              backgroundColor: isSuggestedOn
                ? 'rgba(245, 158, 11, 0.16)'
                : 'rgba(239, 68, 68, 0.14)',
              borderColor: isSuggestedOn
                ? 'rgba(245, 158, 11, 0.38)'
                : 'rgba(239, 68, 68, 0.34)',
            },
          ]}
        >
          <Ionicons
            name={isSuggestedOn ? 'bulb' : 'flash-off'}
            size={32}
            color={isSuggestedOn ? '#F59E0B' : WIN_COLORS.danger}
          />
        </View>

        <Text style={[styles.title, { color: theme.textMain }]}>
          {t('powerConfirmTitle')}
        </Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>{bodyText}</Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.buttonsCol}>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: WIN_COLORS.success }]}
            disabled={submitting !== null}
            onPress={() => handleConfirm('on')}
            activeOpacity={0.85}
          >
            {submitting === 'on' ? (
              <ActivityIndicator size="small" color={WIN_COLORS.white} />
            ) : (
              <>
                <Ionicons name="bulb" size={18} color={WIN_COLORS.white} />
                <Text style={styles.btnText}>{t('powerConfirmYesOn')}</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.btn,
              {
                backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                borderWidth: 1,
                borderColor: WIN_COLORS.danger,
              },
            ]}
            disabled={submitting !== null}
            onPress={() => handleConfirm('off')}
            activeOpacity={0.85}
          >
            {submitting === 'off' ? (
              <ActivityIndicator size="small" color={WIN_COLORS.danger} />
            ) : (
              <>
                <Ionicons name="flash-off" size={18} color={WIN_COLORS.danger} />
                <Text style={[styles.btnText, { color: WIN_COLORS.danger }]}>
                  {t('powerConfirmNoOff')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 22,
    paddingBottom: 30,
    paddingTop: 10,
    alignItems: 'center',
    gap: 12,
  },
  halo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 13,
    color: WIN_COLORS.danger,
    textAlign: 'center',
    fontWeight: '600',
  },
  buttonsCol: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  btn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    color: WIN_COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});

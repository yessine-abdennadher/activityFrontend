import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS } from '../../theme/colors';
import type { ThemeColors } from '../../theme/theme';

export interface ScanSuccessInfo {
  title: string;
  subtitle?: string;
  meta?: string;
}

export interface ScanChoiceOption {
  id: string;
  label: string;
  sublabel?: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onSelect: () => Promise<ScanSuccessInfo | null>;
}

export interface ScanChoicePrompt {
  title: string;
  subtitle?: string;
  options: ScanChoiceOption[];
}

export type ScanValidationOutcome = ScanSuccessInfo | ScanChoicePrompt | null;

function isChoicePrompt(outcome: ScanValidationOutcome): outcome is ScanChoicePrompt {
  return Boolean(outcome && 'options' in outcome && Array.isArray(outcome.options));
}

export interface ClientVenueQrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  /** Called with raw QR string; return success info, a choice prompt (when promo + loyalty exist), or null to close. */
  onValidateQr: (rawQr: string) => Promise<ScanValidationOutcome>;
  theme: ThemeColors;
  isDark: boolean;
}

export const ClientVenueQrScannerModal: React.FC<ClientVenueQrScannerModalProps> = ({
  visible,
  onClose,
  onValidateQr,
  theme,
  isDark,
}) => {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const scanLockedRef = useRef(false);

  const [validating, setValidating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<ScanSuccessInfo | null>(null);
  const [choicePrompt, setChoicePrompt] = useState<ScanChoicePrompt | null>(null);

  useEffect(() => {
    if (visible) {
      scanLockedRef.current = false;
      setValidating(false);
      setErrorMsg(null);
      setSuccessInfo(null);
      setChoicePrompt(null);
    }
  }, [visible]);

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (scanLockedRef.current || !result?.data) return;
    scanLockedRef.current = true;
    setValidating(true);
    setErrorMsg(null);
    try {
      const outcome = await onValidateQr(result.data);
      if (isChoicePrompt(outcome)) {
        setChoicePrompt(outcome);
      } else if (outcome) {
        setSuccessInfo(outcome);
      } else {
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || t('venueQrError'));
    } finally {
      setValidating(false);
    }
  };

  const handlePickOption = async (opt: ScanChoiceOption) => {
    setValidating(true);
    setErrorMsg(null);
    try {
      const outcome = await opt.onSelect();
      setChoicePrompt(null);
      if (outcome) {
        setSuccessInfo(outcome);
      } else {
        onClose();
      }
    } catch (err: any) {
      setChoicePrompt(null);
      setErrorMsg(err?.message || t('venueQrError'));
    } finally {
      setValidating(false);
    }
  };

  const handleRetry = () => {
    scanLockedRef.current = false;
    setErrorMsg(null);
    setSuccessInfo(null);
    setChoicePrompt(null);
  };

  return (
    <ScrollableModal visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.textMain }]}>
          {choicePrompt ? choicePrompt.title : t('clientScanTitle')}
        </Text>

        {successInfo ? (
          <View style={styles.successBox}>
            <View style={styles.successIconWrap}>
              <Ionicons name="checkmark-circle" size={64} color={WIN_COLORS.success} />
            </View>
            <Text style={[styles.successHeading, { color: theme.textMain }]}>
              {t('clientScanSuccessTitle')}
            </Text>
            <Text style={[styles.successMain, { color: WIN_COLORS.success }]}>
              {successInfo.title}
            </Text>
            {successInfo.subtitle ? (
              <Text style={[styles.successSub, { color: theme.textMuted }]}>
                {successInfo.subtitle}
              </Text>
            ) : null}
            {successInfo.meta ? (
              <Text style={[styles.successMeta, { color: theme.textSub }]}>
                {successInfo.meta}
              </Text>
            ) : null}
            <Text style={[styles.successHint, { color: theme.textMuted }]}>
              {t('clientScanSuccessHint')}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.primaryBtn, { backgroundColor: WIN_COLORS.success }]}
            >
              <Text style={styles.primaryBtnText}>{t('clientScanDone')}</Text>
            </TouchableOpacity>
          </View>
        ) : choicePrompt ? (
          <View style={styles.choiceBox}>
            {choicePrompt.subtitle ? (
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                {choicePrompt.subtitle}
              </Text>
            ) : null}
            {choicePrompt.options.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                disabled={validating}
                onPress={() => handlePickOption(opt)}
                activeOpacity={0.85}
                style={[styles.choiceBtn, { backgroundColor: opt.color }]}
              >
                <View style={styles.choiceIconWrap}>
                  <Ionicons name={opt.icon} size={22} color={WIN_COLORS.white} />
                </View>
                <View style={styles.choiceTextWrap}>
                  <Text style={styles.choiceLabel}>{opt.label}</Text>
                  {opt.sublabel ? (
                    <Text style={styles.choiceSublabel}>{opt.sublabel}</Text>
                  ) : null}
                </View>
                {validating ? (
                  <ActivityIndicator size="small" color={WIN_COLORS.white} />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={WIN_COLORS.white} />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={onClose}
              style={[styles.cancelBtnFull, { borderColor: theme.cardBorder }]}
            >
              <Text style={[styles.cancelBtnText, { color: theme.textMuted }]}>
                {t('clientScanCancel')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : !permission?.granted ? (
          <View
            style={[
              styles.permissionBox,
              {
                backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <Ionicons name="camera-outline" size={38} color={theme.primary} />
            <Text style={[styles.permissionTitle, { color: theme.textMain }]}>
              {t('clientScanPermissionTitle')}
            </Text>
            <Text style={[styles.permissionDesc, { color: theme.textMuted }]}>
              {t('clientScanPermissionDesc')}
            </Text>
            <TouchableOpacity
              onPress={requestPermission}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.primaryBtnText}>{t('clientScanPermissionBtn')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.cameraWrapper}>
              <CameraView
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={validating || errorMsg ? undefined : handleBarcodeScanned}
              >
                <View style={styles.overlay}>
                  <View style={styles.scanFrame} />
                  {validating && (
                    <View style={styles.validatingPill}>
                      <ActivityIndicator size="small" color={WIN_COLORS.white} />
                      <Text style={styles.validatingText}>{t('clientScanValidating')}</Text>
                    </View>
                  )}
                </View>
              </CameraView>
            </View>

            <Text style={[styles.hint, { color: theme.textMuted }]}>{t('clientScanHint')}</Text>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={WIN_COLORS.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.actionsRow}>
              {errorMsg ? (
                <TouchableOpacity
                  onPress={handleRetry}
                  style={[styles.primaryBtn, { backgroundColor: theme.primary, flex: 1 }]}
                >
                  <Ionicons name="scan-outline" size={18} color={WIN_COLORS.white} />
                  <Text style={styles.primaryBtnText}>{t('clientScanRetry')}</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.cardBorder }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textMuted }]}>
                  {t('clientScanCancel')}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 6,
    gap: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  cameraWrapper: {
    width: '100%',
    height: 300,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
    gap: 16,
  },
  scanFrame: {
    width: 200,
    height: 200,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: WIN_COLORS.cyanLight,
  },
  validatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
  },
  validatingText: {
    color: WIN_COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  hint: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  choiceBox: {
    gap: 12,
    paddingVertical: 4,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  choiceIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceTextWrap: {
    flex: 1,
    gap: 2,
  },
  choiceLabel: {
    color: WIN_COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  choiceSublabel: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
  },
  permissionBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  permissionDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
  },
  errorText: {
    flex: 1,
    color: WIN_COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    width: '100%',
    borderRadius: 999,
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    color: WIN_COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  cancelBtn: {
    height: 50,
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnFull: {
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  successBox: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  successIconWrap: {
    marginBottom: 4,
  },
  successHeading: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  successMain: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  successSub: {
    fontSize: 14,
    textAlign: 'center',
  },
  successMeta: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  successHint: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 8,
  },
});

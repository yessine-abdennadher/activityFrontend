import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ScrollableModal } from '../ui/ScrollableModal';
import { redeemPromotionCode, type PromotionStatistics } from '../../services/promotionService';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerPromoRedeemModalProps {
  visible: boolean;
  onClose: () => void;
  onRedeemed?: (payload: {
    promotionId: string;
    promotionTitle: string;
    declaredAmount: number;
    statistics: PromotionStatistics | null;
  }) => void;
  theme: ThemeColors;
  isDark: boolean;
}

/**
 * Extract the short WIN-XXXXXX code from a raw QR payload or manual entry.
 */
function extractCodeFromQr(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed.code === 'string') {
      return parsed.code.trim().toUpperCase();
    }
  } catch {
    // Plain code string
  }
  const match = trimmed.toUpperCase().match(/WIN-[A-Z0-9]{4,12}/);
  return match ? match[0] : trimmed.toUpperCase();
}

export const PartnerPromoRedeemModal: React.FC<PartnerPromoRedeemModalProps> = ({
  visible,
  onClose,
  onRedeemed,
  theme,
  isDark,
}) => {
  const [code, setCode] = useState('');
  const [declaredAmount, setDeclaredAmount] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    promotionTitle: string;
    redeemedAt: string;
    declaredAmount: number;
  } | null>(null);

  const [permission, requestPermission] = useCameraPermissions();

  const handleToggleScanner = async () => {
    setErrorMessage(null);
    if (scannerOpen) {
      setScannerOpen(false);
      return;
    }
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setErrorMessage('Autorisez la caméra pour scanner le QR Code, ou saisissez le code manuellement.');
        return;
      }
    }
    setScannerOpen(true);
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    const extracted = extractCodeFromQr(data);
    if (extracted) {
      setCode(extracted);
      setScannerOpen(false);
      setErrorMessage(null);
    }
  };

  const handleSubmit = async () => {
    const cleaned = extractCodeFromQr(code);
    if (!cleaned) {
      setErrorMessage('Veuillez saisir ou scanner un code WIN-XXXXXX.');
      return;
    }
    const parsedAmount = declaredAmount.trim() ? Number(declaredAmount.replace(',', '.')) : undefined;
    if (parsedAmount !== undefined && (!Number.isFinite(parsedAmount) || parsedAmount < 0)) {
      setErrorMessage('Le montant déclaré doit être un nombre positif.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessInfo(null);
    try {
      const res = await redeemPromotionCode({
        code: cleaned,
        ...(parsedAmount !== undefined ? { declaredAmount: parsedAmount } : {}),
      });
      setSuccessInfo({
        promotionTitle: res.promotionTitle,
        redeemedAt: res.redeemedAt,
        declaredAmount: res.declaredAmount,
      });
      setCode('');
      setDeclaredAmount('');
      onRedeemed?.({
        promotionId: res.promotionId,
        promotionTitle: res.promotionTitle,
        declaredAmount: res.declaredAmount,
        statistics: res.statistics,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Code invalide, expiré ou déjà utilisé.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setScannerOpen(false);
    setErrorMessage(null);
    setSuccessInfo(null);
    onClose();
  };

  return (
    <ScrollableModal
      visible={visible}
      onClose={handleClose}
      title="Valider une offre WIN FLASH"
      subtitle="Scannez le QR Code client ou saisissez son code unique WIN-XXXXXX"
      height="82%"
      theme={theme}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity
        style={[
          styles.scanToggleBtn,
          {
            backgroundColor: scannerOpen
              ? '#EF4444'
              : isDark
                ? 'rgba(56, 189, 248, 0.16)'
                : '#EFF6FF',
            borderColor: scannerOpen ? '#EF4444' : '#38BDF8',
          },
        ]}
        onPress={handleToggleScanner}
        activeOpacity={0.85}
      >
        <Ionicons
          name={scannerOpen ? 'close-circle-outline' : 'qr-code-outline'}
          size={18}
          color={scannerOpen ? '#FFFFFF' : '#0284C7'}
        />
        <Text
          style={[
            styles.scanToggleText,
            { color: scannerOpen ? '#FFFFFF' : isDark ? '#38BDF8' : '#0369A1' },
          ]}
        >
          {scannerOpen ? 'Fermer le scanner' : 'Scanner un QR Code'}
        </Text>
      </TouchableOpacity>

      {scannerOpen ? (
        <View style={styles.cameraWrapper}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScanned}
          />
          <View style={styles.cameraHint}>
            <Text style={styles.cameraHintText}>Cadrez le QR Code du client</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.textMuted }]}>Code unique</Text>
        <TextInput
          value={code}
          onChangeText={(txt) => {
            setCode(txt.toUpperCase());
            setErrorMessage(null);
          }}
          placeholder="WIN-AB12CD"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          style={[
            styles.input,
            {
              backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
              borderColor: theme.cardBorder,
              color: theme.textMain,
            },
          ]}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.label, { color: theme.textMuted }]}>
          Montant encaissé (DT, optionnel)
        </Text>
        <TextInput
          value={declaredAmount}
          onChangeText={(txt) => {
            setDeclaredAmount(txt);
            setErrorMessage(null);
          }}
          placeholder="Ex: 25"
          placeholderTextColor={theme.textMuted}
          keyboardType="decimal-pad"
          style={[
            styles.input,
            {
              backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
              borderColor: theme.cardBorder,
              color: theme.textMain,
            },
          ]}
        />
      </View>

      {errorMessage ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {successInfo ? (
        <View style={styles.successBox}>
          <Ionicons name="checkmark-circle" size={18} color="#059669" />
          <View style={{ flex: 1 }}>
            <Text style={styles.successTitle}>Offre validée avec succès</Text>
            <Text style={styles.successSubtitle}>
              {successInfo.promotionTitle}
              {successInfo.declaredAmount > 0 ? ` · ${successInfo.declaredAmount} DT déclarés` : ''}
            </Text>
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="checkmark-done-outline" size={18} color="#FFFFFF" />
        )}
        <Text style={styles.submitBtnText}>
          {submitting ? 'Validation...' : 'Valider le code'}
        </Text>
      </TouchableOpacity>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 28,
  },
  scanToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  scanToggleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cameraWrapper: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  cameraHint: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  cameraHintText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: 12,
    padding: 12,
  },
  successTitle: {
    color: '#059669',
    fontSize: 13,
    fontWeight: '800',
  },
  successSubtitle: {
    color: '#047857',
    fontSize: 12,
    marginTop: 2,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  submitBtnDisabled: {
    opacity: 0.65,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

export default PartnerPromoRedeemModal;

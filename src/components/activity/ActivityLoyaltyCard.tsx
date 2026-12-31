import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/theme';
import type { LoyaltyProgramConfig } from '../../types';
import { ScrollableModal } from '../ui/ScrollableModal';
import { LoyaltyVipCardVisual } from './LoyaltyVipCardVisual';
import { ClientVenueQrScannerModal } from '../qr/ClientVenueQrScannerModal';
import { useTranslation } from '../../hooks/useTranslation';
import {
  fetchUserLoyaltyCard,
  stampLoyaltyCard,
  redeemLoyaltyReward,
  scanVenueForLoyalty,
} from '../../services/loyaltyService';

interface ActivityLoyaltyCardProps {
  activityId: string;
  activityName: string;
  loyaltyProgram?: LoyaltyProgramConfig;
  isLoggedIn: boolean;
  currentUserId?: string;
  isPartnerPreview?: boolean;
  theme: ThemeColors;
  isDark: boolean;
  variant?: 'banner' | 'card';
}

export const ActivityLoyaltyCard: React.FC<ActivityLoyaltyCardProps> = ({
  activityId,
  activityName,
  loyaltyProgram,
  isLoggedIn,
  currentUserId,
  isPartnerPreview = false,
  theme,
  isDark,
  variant = 'banner',
}) => {
  const initialCode = isPartnerPreview
    ? 'A8F3C1'
    : currentUserId
    ? String(currentUserId).slice(-6).toUpperCase()
    : '';
  const [stampsCount, setStampsCount] = useState(isPartnerPreview ? 3 : 0);
  const [rewardsRedeemed, setRewardsRedeemed] = useState(0);
  const [customerCode, setCustomerCode] = useState(initialCode);
  const [passModalVisible, setPassModalVisible] = useState(false);
  const [showPinFallback, setShowPinFallback] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const { t } = useTranslation();

  const loadStatus = useCallback(async () => {
    if (!isLoggedIn || isPartnerPreview || !loyaltyProgram?.isActive || !activityId) return;
    try {
      const data = await fetchUserLoyaltyCard(activityId);
      setStampsCount(data.stampsCount);
      setRewardsRedeemed(data.rewardsRedeemed);
      if (data.customerCode) setCustomerCode(data.customerCode);
    } catch {
      // Silencieux hors-ligne
    }
  }, [activityId, isLoggedIn, isPartnerPreview, loyaltyProgram?.isActive]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  if (!loyaltyProgram?.isActive) return null;

  const requiredStamps = loyaltyProgram.requiredStamps || 5;
  const rewardLabel = loyaltyProgram.rewardLabel || `${requiredStamps + 1}ème passage offert`;
  const rewardReady = stampsCount >= requiredStamps;

  const handleActionPress = () => {
    if (isPartnerPreview) {
      Alert.alert(
        'Aperçu Carte VIP Privilège',
        'Voici le rendu Premium de votre carte de fidélité. Vos clients peuvent présenter leur Code Pass ou QR Code en caisse pour cumuler leurs tampons.'
      );
      return;
    }
    if (!isLoggedIn) {
      Alert.alert(
        'Connexion requise',
        'Connectez-vous à votre compte WIN pour obtenir votre Carte Privilège et cumuler des tampons.'
      );
      return;
    }
    setShowPinFallback(false);
    setPinInput('');
    setPassModalVisible(true);
  };

  const handleConfirmPinFallback = async () => {
    if (pinInput.trim().length < 4) {
      Alert.alert('Code requis', 'Le code comptoir comporte au moins 4 chiffres.');
      return;
    }
    setSubmitting(true);
    try {
      if (rewardReady) {
        const res = await redeemLoyaltyReward(activityId, pinInput.trim());
        setStampsCount(res.card.stampsCount);
        setRewardsRedeemed(res.card.rewardsRedeemed);
        setPassModalVisible(false);
        Alert.alert('Félicitations', res.message);
      } else {
        const res = await stampLoyaltyCard(activityId, pinInput.trim());
        setStampsCount(res.card.stampsCount);
        setPassModalVisible(false);
        Alert.alert('Passage validé', res.message);
      }
    } catch (err: any) {
      Alert.alert('Validation refusée', err.message || 'Vérifiez le code saisi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={variant === 'banner' ? styles.bannerWrapper : styles.wrapper}>
      {variant === 'banner' ? (
        /* Carte Fidélité unifiée (assortie aux onglets Infos & Avis) */
        <View
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            borderWidth: 1,
            borderRadius: 20,
            padding: 16,
            gap: 14,
          }}
        >
          {/* En-tête sobre : icône + titre + compteur */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: rewardReady ? 'rgba(16, 185, 129, 0.14)' : 'rgba(37, 99, 235, 0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={rewardReady ? 'gift' : 'ribbon'}
                  size={20}
                  color={rewardReady ? '#10B981' : theme.primary}
                />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textMain }} numberOfLines={1}>
                  {rewardReady ? 'Récompense débloquée' : 'Carte Fidélité WIN'}
                </Text>
                <Text style={{ fontSize: 13, color: theme.textMuted }} numberOfLines={1}>
                  {rewardLabel}
                </Text>
              </View>
            </View>

            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: rewardReady
                  ? 'rgba(16, 185, 129, 0.14)'
                  : isDark
                  ? '#1E293B'
                  : '#F1F5F9',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: rewardReady ? '#059669' : theme.textMain,
                }}
              >
                {rewardReady ? 'Prête' : `${stampsCount}/${requiredStamps}`}
              </Text>
            </View>
          </View>

          {/* Rangée visuelle des tampons */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {Array.from({ length: Math.min(requiredStamps, 10) }).map((_, idx) => {
              const filled = idx < stampsCount;
              return (
                <View
                  key={`loyalty-dot-${idx}`}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: filled
                      ? rewardReady
                        ? '#10B981'
                        : theme.primary
                      : isDark
                      ? '#1E293B'
                      : '#F1F5F9',
                    borderWidth: filled ? 0 : 1,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <Ionicons
                    name={filled ? 'checkmark' : 'ellipse-outline'}
                    size={13}
                    color={filled ? '#FFFFFF' : theme.textMuted}
                  />
                </View>
              );
            })}
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: rewardReady ? '#10B981' : isDark ? '#1E293B' : '#FEF3C7',
              }}
            >
              <Ionicons
                name="gift-outline"
                size={14}
                color={rewardReady ? '#FFFFFF' : '#D97706'}
              />
            </View>
          </View>

          {/* Barre de progression fine */}
          <View
            style={{
              height: 6,
              borderRadius: 999,
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${Math.min(100, Math.round((stampsCount / Math.max(1, requiredStamps)) * 100))}%`,
                height: '100%',
                borderRadius: 999,
                backgroundColor: rewardReady ? '#10B981' : theme.primary,
              }}
            />
          </View>

          {/* Actions équilibrées : Scan direct (1 tap) + Voir la carte */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                height: 46,
                borderRadius: 999,
                backgroundColor: rewardReady ? '#10B981' : theme.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
              }}
              onPress={() => {
                if (!isLoggedIn && !isPartnerPreview) {
                  handleActionPress();
                  return;
                }
                setScannerVisible(true);
              }}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('clientScanBtnLoyalty')}
            >
              <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                {rewardReady ? 'Scanner pour réclamer' : 'Scanner (+1)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                height: 46,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: theme.cardBorder,
                paddingHorizontal: 16,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={handleActionPress}
              activeOpacity={0.8}
            >
              <Text style={{ color: theme.textMain, fontSize: 13.5, fontWeight: '700' }}>
                Détails
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Format Carte Visuelle Complète (UIverse) */
        <>
          <LoyaltyVipCardVisual
            venueName={activityName}
            rewardLabel={rewardLabel}
            stampsCount={stampsCount}
            requiredStamps={requiredStamps}
            customerCode={customerCode || '001'}
            activityId={activityId}
            rewardReady={rewardReady}
            flippable={true}
          />

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: rewardReady ? '#059669' : '#1E1B4B' },
            ]}
            onPress={handleActionPress}
            activeOpacity={0.85}
          >
            <Ionicons
              name={rewardReady ? 'gift' : 'qr-code'}
              size={16}
              color="#FCD34D"
            />
            <Text style={styles.actionBtnText}>
              {rewardReady
                ? 'Présenter mon Pass pour réclamer mon cadeau'
                : 'Présenter mon Pass Fidélité en caisse'}
            </Text>
          </TouchableOpacity>

          {rewardsRedeemed > 0 && (
            <Text style={[styles.redeemedNote, { color: theme.textMuted }]}>
              Vous avez déjà débloqué {rewardsRedeemed} récompense(s) chez {activityName}.
            </Text>
          )}
        </>
      )}

      {/* Modale Pass Client (QR + Code Pass + Option Comptoir) */}
      <ScrollableModal
        visible={passModalVisible}
        onClose={() => {
          setPassModalVisible(false);
          loadStatus();
        }}
        title={rewardReady ? 'Réclamer votre Récompense' : 'Mon Pass Fidélité WIN'}
        subtitle={`Scannez le QR Comptoir de ${activityName} pour valider`}
        height="76%"
        theme={theme}
        contentContainerStyle={styles.modalContent}
      >
        {/* Rappel Visuel VIP dans la modale */}
        <LoyaltyVipCardVisual
          venueName={activityName}
          rewardLabel={rewardLabel}
          stampsCount={stampsCount}
          requiredStamps={requiredStamps}
          customerCode={customerCode || '001'}
          activityId={activityId}
          rewardReady={rewardReady}
          flippable={false}
        />

        {/* Action principale : Le CLIENT scanne le QR du lieu */}
        <TouchableOpacity
          style={[styles.refreshBtn, { backgroundColor: theme.primary, borderColor: theme.primary }]}
          onPress={() => {
            setPassModalVisible(false);
            setScannerVisible(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="scan-outline" size={16} color="#FFFFFF" />
          <Text style={[styles.refreshBtnText, { color: '#FFFFFF' }]}>
            {t('clientScanBtnLoyalty')}
          </Text>
        </TouchableOpacity>

        {/* Bouton rafraîchir le statut après validation */}
        <TouchableOpacity
          style={[styles.refreshBtn, { borderColor: theme.primary }]}
          onPress={loadStatus}
        >
          <Ionicons name="refresh" size={15} color={theme.primary} />
          <Text style={[styles.refreshBtnText, { color: theme.primary }]}>
            Actualiser mes tampons
          </Text>
        </TouchableOpacity>

        {/* Option secondaire : Code Comptoir (si le commerce préfère) */}
        <TouchableOpacity
          style={styles.fallbackToggle}
          onPress={() => setShowPinFallback(!showPinFallback)}
        >
          <Text style={[styles.fallbackToggleText, { color: theme.textMuted }]}>
            {showPinFallback ? 'Masquer le code comptoir' : 'Ou valider avec le code comptoir du lieu'}
          </Text>
        </TouchableOpacity>

        {showPinFallback && (
          <View style={styles.pinFallbackBox}>
            <TextInput
              style={[
                styles.pinInput,
                {
                  backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                  color: theme.textMain,
                  borderColor: theme.cardBorder,
                },
              ]}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              value={pinInput}
              onChangeText={(v) => setPinInput(v.replace(/\D/g, ''))}
              placeholder="Code PIN"
              placeholderTextColor={theme.textMuted}
            />
            <TouchableOpacity
              style={[styles.pinConfirmBtn, { backgroundColor: '#4F46E5' }]}
              onPress={handleConfirmPinFallback}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.pinConfirmText}>Valider</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollableModal>
      <ClientVenueQrScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        theme={theme}
        isDark={isDark}
        onValidateQr={async (rawQr) => {
          const res = await scanVenueForLoyalty(rawQr, rewardReady ? 'redeem' : 'stamp');
          if (res.requiresPin) {
            setScannerVisible(false);
            setShowPinFallback(true);
            setPassModalVisible(true);
            Alert.alert(t('clientScanTitle'), t('clientScanStaticPinInfo'));
            return null;
          }
          await loadStatus();
          return {
            title: res.message,
            subtitle: res.activityName || activityName,
            meta: res.validatedAt
              ? new Date(res.validatedAt).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : undefined,
          };
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    gap: 8,
  },
  bannerWrapper: {
    marginBottom: 6,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  bannerIconPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextCol: {
    flex: 1,
    gap: 2,
  },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  bannerBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  bannerBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  bannerSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  bannerActionIcon: {
    paddingLeft: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(252, 211, 77, 0.4)',
  },
  actionBtnText: {
    color: '#FEF3C7',
    fontSize: 12.5,
    fontWeight: '800',
  },
  redeemedNote: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    alignItems: 'center',
    gap: 12,
  },
  passBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  qrFrame: {
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  qrImage: {
    width: 150,
    height: 150,
  },
  codeOverline: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  codePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
  },
  codeText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 3,
  },
  passHelp: {
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  fallbackToggle: {
    paddingVertical: 6,
  },
  fallbackToggleText: {
    fontSize: 11.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  pinFallbackBox: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    alignItems: 'center',
  },
  pinInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 4,
  },
  pinConfirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  pinConfirmText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});

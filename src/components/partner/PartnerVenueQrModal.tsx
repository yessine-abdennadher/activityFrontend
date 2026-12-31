import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import {
  fetchPartnerVenueQrToken,
  type VenueQrTokenResponse,
} from '../../services/loyaltyService';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS } from '../../theme/colors';
import type { ThemeColors } from '../../theme/theme';

export interface PartnerVenueQrModalProps {
  visible: boolean;
  activityId: string;
  activityName?: string;
  onClose: () => void;
  theme: ThemeColors;
  isDark: boolean;
}

export const PartnerVenueQrModal: React.FC<PartnerVenueQrModalProps> = ({
  visible,
  activityId,
  activityName,
  onClose,
  theme,
  isDark,
}) => {
  const { t, language } = useTranslation();
  const isRTL = language === 'ar';

  const [tab, setTab] = useState<'live' | 'print'>('live');
  const [qrData, setQrData] = useState<VenueQrTokenResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadToken = useCallback(async () => {
    if (!activityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPartnerVenueQrToken(activityId);
      setQrData(res);
      const msLeft = Math.max(0, new Date(res.expiresAt).getTime() - Date.now());
      setSecondsLeft(Math.ceil(msLeft / 1000));
    } catch (err: any) {
      setError(err?.message || t('venueQrError'));
    } finally {
      setLoading(false);
    }
  }, [activityId, t]);

  useEffect(() => {
    if (!visible) return;
    loadToken();
  }, [visible, loadToken]);

  // Countdown + auto-refresh when live QR expires
  useEffect(() => {
    if (!visible || tab !== 'live' || !qrData) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((new Date(qrData.expiresAt).getTime() - Date.now()) / 1000);
      if (remaining <= 0) {
        setSecondsLeft(0);
        loadToken();
      } else {
        setSecondsLeft(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [visible, tab, qrData, loadToken]);

  const activePayload = tab === 'live' ? qrData?.qrPayload : qrData?.staticPayload;
  const qrImageUrl = activePayload
    ? `https://api.qrserver.com/v1/create-qr-code/?size=420x420&data=${encodeURIComponent(activePayload)}`
    : null;

  const handleShareStatic = async () => {
    if (!qrImageUrl) return;
    try {
      await Share.share({
        message: `${activityName || qrData?.activityName || 'WIN'} — QR Comptoir WIN\n${qrImageUrl}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <ScrollableModal visible={visible} onClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.textMain }]}>{t('venueQrTitle')}</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>{t('venueQrSubtitle')}</Text>
        </View>

        <View
          style={[
            styles.tabRow,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100,
              borderColor: theme.cardBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => setTab('live')}
            style={[
              styles.tabBtn,
              tab === 'live' && { backgroundColor: theme.primary },
            ]}
          >
            <Ionicons
              name="radio-outline"
              size={16}
              color={tab === 'live' ? WIN_COLORS.white : theme.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                { color: tab === 'live' ? WIN_COLORS.white : theme.textMuted },
              ]}
            >
              {t('venueQrTabLive')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('print')}
            style={[
              styles.tabBtn,
              tab === 'print' && { backgroundColor: theme.primary },
            ]}
          >
            <Ionicons
              name="print-outline"
              size={16}
              color={tab === 'print' ? WIN_COLORS.white : theme.textMuted}
            />
            <Text
              style={[
                styles.tabText,
                { color: tab === 'print' ? WIN_COLORS.white : theme.textMuted },
              ]}
            >
              {t('venueQrTabPrint')}
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.qrCard,
            {
              backgroundColor: WIN_COLORS.white,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          {loading && !qrData ? (
            <View style={styles.placeholder}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={styles.loadingText}>{t('venueQrLoading')}</Text>
            </View>
          ) : error && !qrData ? (
            <View style={styles.placeholder}>
              <Ionicons name="alert-circle-outline" size={34} color={WIN_COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity
                onPress={loadToken}
                style={[styles.refreshBtn, { backgroundColor: theme.primary }]}
              >
                <Ionicons name="refresh-outline" size={16} color={WIN_COLORS.white} />
                <Text style={styles.refreshBtnText}>{t('venueQrRefresh')}</Text>
              </TouchableOpacity>
            </View>
          ) : qrImageUrl ? (
            <>
              <Image
                source={{ uri: qrImageUrl }}
                style={styles.qrImage}
                resizeMode="contain"
                accessibilityLabel={t('venueQrTitle')}
              />
              {tab === 'live' && (
                <View style={styles.timerBadge}>
                  <Ionicons name="time-outline" size={14} color={WIN_COLORS.cyanDark} />
                  <Text style={styles.timerText}>
                    {t('venueQrExpiresIn').replace('{{seconds}}', String(secondsLeft))}
                  </Text>
                </View>
              )}
            </>
          ) : null}
        </View>

        <Text style={[styles.hint, { color: theme.textMuted }]}>
          {tab === 'live' ? t('venueQrLiveHint') : t('venueQrPrintHint')}
        </Text>

        {tab === 'live' ? (
          <TouchableOpacity
            onPress={loadToken}
            disabled={loading}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="refresh-outline" size={18} color={WIN_COLORS.white} />
            <Text style={styles.primaryBtnText}>{t('venueQrRefresh')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleShareStatic}
            disabled={!qrImageUrl}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="share-social-outline" size={18} color={WIN_COLORS.white} />
            <Text style={styles.primaryBtnText}>{t('venueQrShare')}</Text>
          </TouchableOpacity>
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
  header: {
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  tabRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  qrCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    minHeight: 280,
    gap: 12,
  },
  qrImage: {
    width: 230,
    height: 230,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E0F2FE',
  },
  timerText: {
    fontSize: 12,
    fontWeight: '800',
    color: WIN_COLORS.cyanDark,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  loadingText: {
    fontSize: 13,
    color: WIN_COLORS.slate500,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
    color: WIN_COLORS.danger,
    textAlign: 'center',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  refreshBtnText: {
    color: WIN_COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 999,
  },
  primaryBtnText: {
    color: WIN_COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});

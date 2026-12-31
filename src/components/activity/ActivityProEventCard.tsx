import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert, Share, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActivityEvent, ActivityPromotion } from '../../types';
import type { ThemeColors } from '../../theme/theme';
import { getOfferBadgeLabel } from '../../utils/promoHelpers';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS } from '../../theme/colors';
import {
  claimPromotion,
  scanVenueToRedeemPromoClaim,
  type OfferClaimResult,
} from '../../services/promotionService';
import { ClientVenueQrScannerModal } from '../qr/ClientVenueQrScannerModal';

interface ActivityProEventCardProps {
  events?: ActivityEvent[];
  promotion?: ActivityPromotion;
  promotionId?: string;
  isLoggedIn?: boolean;
  language: string;
  theme?: ThemeColors;
  isDark?: boolean;
  phone?: string;
  whatsapp?: string;
  activityName?: string;
  onBookPromo?: () => void;
}

export const ActivityProEventCard: React.FC<ActivityProEventCardProps> = ({
  events,
  promotion,
  promotionId,
  isLoggedIn = false,
  language,
  theme,
  isDark = false,
  phone,
  whatsapp,
  activityName = 'votre établissement',
  onBookPromo,
}) => {
  const { t } = useTranslation();
  const isArabic = language === 'ar';
  const [claiming, setClaiming] = useState(false);
  const [claimResult, setClaimResult] = useState<OfferClaimResult | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [scannerVisible, setScannerVisible] = useState(false);

  const handleClaimFlashOffer = async () => {
    if (!promotionId) {
      handleClaimPromo();
      return;
    }
    if (!isLoggedIn) {
      Alert.alert(t('clientScanTitle'), t('qrLoginRequired'));
      return;
    }
    setClaiming(true);
    setClaimError(null);
    try {
      const claim = await claimPromotion(String(promotionId));
      setClaimResult(claim);
    } catch (err: any) {
      setClaimError(err?.message || t('error'));
    } finally {
      setClaiming(false);
    }
  };

  const handleShareCode = async () => {
    if (!claimResult?.code) return;
    try {
      await Share.share({
        message: `${claimResult.code} — ${promotion?.promoLabel || 'WIN FLASH'} (${activityName})`,
      });
    } catch {
      // ignore cancel
    }
  };

  const handleClaimPromo = () => {
    if (onBookPromo) {
      onBookPromo();
      return;
    }
    const targetContact = whatsapp || phone;
    if (!targetContact) return;

    const cleanNum = targetContact.replace(/[^0-9]/g, '');
    const promoTitle = promotion?.promoLabel || `-${promotion?.discountPercent || 20}%`;
    const message = isArabic
      ? `مرحباً، أود الاستفادة من عرضكم الخاص "${promoTitle}" الذي شاهدته على تطبيق WIN.`
      : `Bonjour, je souhaite profiter de votre offre "${promoTitle}" vue sur WIN.`;

    const url = `https://wa.me/216${cleanNum.replace(/^216/, '')}?text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <>
      {/* ── 1. OFFRE WIN FLASH (DESIGN RICHE STYLE GLOVO / THEFORK) ── */}
      {promotion?.isPromo && (() => {
        const promoAny = promotion as any;
        const origPrice = typeof promoAny.originalPrice === 'number' && promoAny.originalPrice > 0 ? promoAny.originalPrice : null;
        const promoPrice = typeof promoAny.promoPrice === 'number' ? promoAny.promoPrice : (typeof promoAny.promotionalPrice === 'number' ? promoAny.promotionalPrice : null);
        const savings = origPrice !== null && promoPrice !== null && origPrice > promoPrice ? Number((origPrice - promoPrice).toFixed(2)) : null;
        const remaining = typeof promoAny.remainingQuantity === 'number' ? promoAny.remainingQuantity : null;
        const qtyLimit = typeof promoAny.quantityLimit === 'number' && promoAny.quantityLimit > 0 ? promoAny.quantityLimit : null;
        const progressRatio = remaining !== null && qtyLimit !== null ? Math.min(1, Math.max(0.05, (qtyLimit - remaining) / qtyLimit)) : null;
        const descText = typeof promoAny.description === 'string' && promoAny.description.trim() ? promoAny.description.trim() : null;

        return (
          <View
            style={[
              styles.promoCard,
              {
                backgroundColor: theme?.cardBg || (isDark ? WIN_COLORS.darkCard : WIN_COLORS.white),
                borderColor: theme?.cardBorder || (isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200),
                borderWidth: 1,
                padding: 16,
                borderRadius: 20,
                gap: 12,
              },
            ]}
          >
            {/* Header : Gros badge valeur + urgence */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EF4444', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
                <Ionicons name="flash" size={14} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 0.3 }}>
                  {getOfferBadgeLabel(promotion.offerType, promotion.discountPercent)}
                </Text>
              </View>
              {remaining !== null && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: isDark ? '#3B0764' : '#FEF2F2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
                  <Ionicons name="flame-outline" size={13} color="#DC2626" />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#DC2626' }}>
                    {t('offersRemainingLabel').replace('{{count}}', String(remaining))}
                  </Text>
                </View>
              )}
            </View>

            {/* Titre + description */}
            <View style={{ gap: 4 }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '900',
                  color: theme?.textMain || (isDark ? '#FFFFFF' : '#0F172A'),
                }}
              >
                {promotion.promoLabel || `Remise de -${promotion.discountPercent}%`}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 19,
                  color: theme?.textMuted || (isDark ? '#CBD5E1' : '#475569'),
                }}
              >
                {descText ||
                  (promotion.promoType === 'item' && promotion.targetItem
                    ? isArabic
                      ? `تخفيض حصري خاص بـ : ${promotion.targetItem}`
                      : `Offre exclusive sur : ${promotion.targetItem}`
                    : isArabic
                    ? 'تخفيض شامل ومباشر على كامل الفاتورة'
                    : "Réduction valable sur toute l'addition")}
              </Text>
            </View>

            {/* Prix barré → Prix promo + économie */}
            {(promoPrice !== null || origPrice !== null) && (
              <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, paddingVertical: 4 }}>
                {promoPrice !== null && (
                  <Text style={{ fontSize: 24, fontWeight: '900', color: '#DC2626' }}>
                    {promoPrice} DT
                  </Text>
                )}
                {origPrice !== null && (
                  <Text style={{ fontSize: 15, fontWeight: '600', color: theme?.textMuted || '#94A3B8', textDecorationLine: 'line-through' }}>
                    {origPrice} DT
                  </Text>
                )}
                {savings !== null && (
                  <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#15803D' }}>
                      {t('offersYouSave').replace('{{amount}}', String(savings))}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Jauge de disponibilité */}
            {progressRatio !== null && (
              <View style={{ height: 6, borderRadius: 999, backgroundColor: isDark ? '#1E293B' : '#FEE2E2', overflow: 'hidden' }}>
                <View style={{ width: `${Math.round(progressRatio * 100)}%`, height: '100%', backgroundColor: '#EF4444', borderRadius: 999 }} />
              </View>
            )}

            {/* 3 puces conditions */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                <Ionicons name="storefront-outline" size={13} color={theme?.textMuted || '#64748B'} />
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme?.textMuted || '#475569' }}>
                  {t('offersConditionOnSite')}
                </Text>
              </View>
              {Boolean(promotion.validUntil) && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                  <Ionicons name="time-outline" size={13} color={theme?.textMuted || '#64748B'} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme?.textMuted || '#475569' }}>
                    {promotion.validUntil}
                  </Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}>
                <Ionicons name="person-outline" size={13} color={theme?.textMuted || '#64748B'} />
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme?.textMuted || '#475569' }}>
                  {t('offersConditionSingleUse')}
                </Text>
              </View>
            </View>

            {/* Action principale : Réclamer / Code + Scanner QR */}
            {claimResult ? (
              <View style={{ gap: 10, marginTop: 2 }}>
                <View style={{ paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: isDark ? '#1E293B' : '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', gap: 4 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: isDark ? '#FCA5A5' : '#991B1B' }}>
                    {t('offersShowCode')}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 20, fontWeight: '900', color: '#DC2626', letterSpacing: 1.5 }}>
                      {claimResult.code}
                    </Text>
                    <TouchableOpacity onPress={handleShareCode} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="share-outline" size={20} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.claimBtn, { backgroundColor: theme?.primary || WIN_COLORS.blue, height: 50, borderRadius: 999 }]}
                  onPress={() => setScannerVisible(true)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
                  <Text style={[styles.claimBtnText, { fontSize: 14.5 }]}>{t('clientScanBtnPromo')}</Text>
                </TouchableOpacity>
              </View>
            ) : promotionId ? (
              <View style={{ gap: 6, marginTop: 2 }}>
                {claimError ? (
                  <Text style={{ fontSize: 12, color: WIN_COLORS.danger, fontWeight: '600', textAlign: 'center' }}>
                    {claimError}
                  </Text>
                ) : null}
                <TouchableOpacity
                  style={[styles.claimBtn, { backgroundColor: '#EF4444', height: 50, borderRadius: 999 }]}
                  onPress={handleClaimFlashOffer}
                  disabled={claiming}
                  activeOpacity={0.85}
                >
                  {claiming ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="ticket-outline" size={17} color="#FFFFFF" />
                      <Text style={[styles.claimBtnText, { fontSize: 15 }]}>{t('offersClaimBtn')}</Text>
                      <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.claimBtn, { backgroundColor: '#EF4444', height: 50, borderRadius: 999, marginTop: 2 }]}
                onPress={handleClaimPromo}
                activeOpacity={0.85}
              >
                <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
                <Text style={[styles.claimBtnText, { fontSize: 15 }]}>{t('offersClaimBtn')}</Text>
                <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            {theme ? (
              <ClientVenueQrScannerModal
                visible={scannerVisible}
                onClose={() => setScannerVisible(false)}
                theme={theme}
                isDark={isDark}
                onValidateQr={async (rawQr) => {
                  const res = await scanVenueToRedeemPromoClaim({
                    qrPayload: rawQr,
                    claimId: claimResult?.claimId,
                  });
                  if (res.requiresCode) {
                    setClaimError(t('clientScanStaticCodeInfo'));
                    return null;
                  }
                  return {
                    title: res.promotionTitle || promotion.promoLabel || 'WIN FLASH',
                    subtitle: res.venueName || activityName,
                    meta: claimResult?.code
                      ? `${claimResult.code} · ${new Date(res.redeemedAt || Date.now()).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : undefined,
                  };
                }}
              />
            ) : null}
          </View>
        );
      })()}

      {/* ── 2. ÉVÉNEMENT / SOIRÉE LIVE (DESIGN UNIFIÉ INFOS & AVIS) ── */}
      {Boolean(events && events.length > 0) && (() => {
        const evt = events![0];
        const hasContact = Boolean(whatsapp || phone);

        const handleEventContact = () => {
          const targetContact = whatsapp || phone;
          if (!targetContact) return;
          const cleanNum = targetContact.replace(/[^0-9]/g, '');
          const message = isArabic
            ? `مرحباً، أود الاستفسار أو الحجز بخصوص "${evt.title}" في ${activityName} عبر تطبيق WIN.`
            : `Bonjour, je souhaite me renseigner / réserver pour "${evt.title}" chez ${activityName} (vu sur WIN).`;
          const url = `https://wa.me/216${cleanNum.replace(/^216/, '')}?text=${encodeURIComponent(message)}`;
          Linking.openURL(url).catch(() => {});
        };

        const handleShareEvent = async () => {
          try {
            await Share.share({
              message: `${evt.title} — ${activityName}${evt.date ? ` (${evt.date}${evt.time ? ` · ${evt.time}` : ''})` : ''} · WIN`,
            });
          } catch {
            // ignore cancel
          }
        };

        return (
          <View
            style={{
              backgroundColor: theme?.cardBg || (isDark ? WIN_COLORS.darkCard : WIN_COLORS.white),
              borderColor: theme?.cardBorder || (isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200),
              borderWidth: 1,
              borderRadius: 20,
              padding: 16,
              gap: 12,
              marginBottom: 14,
            }}
          >
            {/* En-tête : badge Événement + pastille date/heure */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(147, 51, 234, 0.12)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
                <Ionicons name="musical-notes" size={13} color={WIN_COLORS.purple} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: WIN_COLORS.purple }}>
                  {isArabic ? 'سهرة / فعالية' : 'Événement'}
                </Text>
              </View>
              {Boolean(evt.date) && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
                  <Ionicons name="calendar-outline" size={13} color={theme?.textMuted || '#64748B'} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme?.textMain || '#0F172A' }}>
                    {evt.date}{evt.time ? ` · ${evt.time}` : ''}
                  </Text>
                </View>
              )}
            </View>

            {/* Titre & description lisibles */}
            <View style={{ gap: 5 }}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: theme?.textMain || (isDark ? '#FFFFFF' : '#0F172A') }}>
                {evt.title}
              </Text>
              {Boolean(evt.description) && (
                <Text style={{ fontSize: 13.5, lineHeight: 20, color: theme?.textMuted || (isDark ? '#CBD5E1' : '#475569') }}>
                  {evt.description}
                </Text>
              )}
            </View>

            {/* Actions propres : Réserver / Partager */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 }}>
              {hasContact ? (
                <TouchableOpacity
                  style={{
                    flex: 1,
                    height: 46,
                    borderRadius: 999,
                    backgroundColor: WIN_COLORS.purple,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 7,
                  }}
                  onPress={handleEventContact}
                  activeOpacity={0.85}
                >
                  <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                    {isArabic ? 'حجز / استفسار' : 'Réserver / Infos'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={{
                  height: 46,
                  flex: hasContact ? 0 : 1,
                  paddingHorizontal: 18,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: theme?.cardBorder || (isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200),
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
                onPress={handleShareEvent}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={17} color={theme?.textMain || '#0F172A'} />
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme?.textMain || '#0F172A' }}>
                  {isArabic ? 'مشاركة' : 'Partager'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })()}
    </>
  );
};

const styles = StyleSheet.create({
  promoCard: {
    borderWidth: 1.2,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  promoMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  promoIconPill: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  promoTextCol: {
    flex: 1,
    gap: 3,
  },
  titleWithPercentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  promoTitle: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  discountBadge: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  promoSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  validityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  validityText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  claimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  claimBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  eventCard: {
    borderWidth: 1.2,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eventIconPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#7E22CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  eventDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  eventDateText: {
    fontSize: 11,
    fontWeight: '600',
  },
  eventDescription: {
    fontSize: 11.5,
    lineHeight: 16,
    paddingLeft: 42,
  },
});

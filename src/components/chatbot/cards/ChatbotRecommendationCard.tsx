/**
 * ChatbotRecommendationCard.tsx
 * Carte verticale "Showcase" premium (style Airbnb / TheFork) aux couleurs officielles WIN.
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { activityActionService } from '../../../services/activityActionService';
import { WIN_COLORS, WIN_GRADIENTS } from '../../../theme/colors';
import type { ChatCardItem } from '../types/chatbot.types';

interface ChatbotRecommendationCardProps {
  card: ChatCardItem;
  onPress?: (id: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  onOpenWhatsApp?: (card: ChatCardItem) => void;
  onOpenDirections?: (card: ChatCardItem) => void;
}

export const ChatbotRecommendationCard: React.FC<ChatbotRecommendationCardProps> = ({
  card,
  onPress,
  isFavorite = false,
  onToggleFavorite,
  onOpenWhatsApp,
  onOpenDirections,
}) => {
  const { theme, isDark, language } = usePreferences();
  const [imageError, setImageError] = React.useState(false);
  const isRTL = language === 'ar';

  const hasValidImage = Boolean(
    !imageError &&
      card.imageUrl &&
      typeof card.imageUrl === 'string' &&
      /^https?:\/\//i.test(card.imageUrl.trim())
  );
  const isTitleArabic = /[\u0600-\u06FF]/.test(card.name || '');

  const ctaLabel =
    language === 'ar' ? 'عرض البطاقة' : language === 'en' ? 'View place' : 'Voir la fiche';

  // Badge unique et fort sur la photo (Promo > Event > Catégorie)
  const heroBadge = React.useMemo(() => {
    if (card.promotion?.isPromo) {
      const label = card.promotion.discountPercent
        ? `-${card.promotion.discountPercent}%`
        : card.promotion.promoPrice != null
        ? `${card.promotion.promoPrice} DT`
        : language === 'ar'
        ? 'عرض'
        : 'Promo';
      return { label, bg: WIN_COLORS.success, icon: 'pricetag' as const };
    }
    if (card.events && card.events.length > 0) {
      return {
        label: language === 'ar' ? 'فعالية' : language === 'en' ? 'Event' : 'Événement',
        bg: WIN_COLORS.purple,
        icon: 'musical-notes' as const,
      };
    }
    if (card.category) {
      return {
        label: card.category,
        bg: 'rgba(15, 23, 42, 0.72)',
        icon: null,
      };
    }
    return null;
  }, [card.promotion, card.events, card.category, language]);

  // Ligne 3 unique (Promo > Event > Prix)
  const highlightLine = React.useMemo(() => {
    if (card.promotion?.isPromo) {
      if (card.promotion.promoPrice != null) {
        const orig =
          card.promotion.originalPrice != null ? ` · au lieu de ${card.promotion.originalPrice} DT` : '';
        return {
          text: `${card.promotion.promoPrice} DT${orig}`,
          color: WIN_COLORS.success,
          icon: 'pricetag-outline' as const,
        };
      }
      if (card.promotion.promoLabel) {
        return {
          text: card.promotion.promoLabel,
          color: WIN_COLORS.success,
          icon: 'pricetag-outline' as const,
        };
      }
    }
    if (card.events && card.events.length > 0) {
      const ev = card.events[0];
      const when = [ev.date, ev.time].filter(Boolean).join(' · ');
      const priceTxt =
        ev.price === 0 ? (language === 'ar' ? 'مجاني' : 'Gratuit') : ev.price != null ? `${ev.price} DT` : '';
      return {
        text: [ev.title, when, priceTxt].filter(Boolean).join(' · '),
        color: WIN_COLORS.purple,
        icon: 'calendar-outline' as const,
      };
    }
    const priceText =
      card.priceMin != null && card.priceMax != null
        ? `${card.priceMin} – ${card.priceMax} DT`
        : card.priceMin != null
        ? `${card.priceMin} DT+`
        : card.priceLevel || '';
    if (priceText) {
      return {
        text: priceText,
        color: theme.textMuted,
        icon: 'wallet-outline' as const,
      };
    }
    return null;
  }, [card.promotion, card.events, card.priceMin, card.priceMax, card.priceLevel, language, theme.textMuted]);

  const locationText = [
    card.address || card.city || '',
    card.distanceKm != null ? `${Number(card.distanceKm).toFixed(1)} km` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const hasDirections = Boolean(
    card.coordinates?.latitude && card.coordinates?.longitude && onOpenDirections
  );
  const hasMenuUrl = Boolean(
    card.menuPdfUrl && /^https?:\/\//i.test(card.menuPdfUrl.trim())
  );

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.cardBg,
          borderColor: isDark ? 'rgba(255,255,255,0.10)' : WIN_COLORS.slate200,
        },
      ]}
      activeOpacity={0.9}
      onPress={() => onPress?.(card.id)}
      accessibilityRole="button"
      accessibilityLabel={card.name}
    >
      {/* ── Photo nette 148px ── */}
      <View style={styles.imageContainer}>
        {hasValidImage ? (
          <Image
            source={{ uri: card.imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <LinearGradient
            colors={WIN_GRADIENTS.buttonPrimary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.imagePlaceholder}
          >
            <Ionicons name="compass-outline" size={32} color="rgba(255,255,255,0.9)" />
          </LinearGradient>
        )}

        <LinearGradient
          colors={['rgba(15,23,42,0.16)', 'transparent', 'rgba(15,23,42,0.42)']}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Badge unique fort à gauche */}
        {heroBadge ? (
          <View
            style={[
              styles.heroBadge,
              isRTL ? { right: 10 } : { left: 10 },
              { backgroundColor: heroBadge.bg },
            ]}
          >
            {heroBadge.icon ? (
              <Ionicons name={heroBadge.icon} size={11} color="#FFFFFF" />
            ) : null}
            <Text style={styles.heroBadgeText} numberOfLines={1}>
              {heroBadge.label}
            </Text>
          </View>
        ) : null}

        {/* Bouton favori rond en verre dépoli à droite */}
        {onToggleFavorite ? (
          <TouchableOpacity
            style={[styles.favGlassBtn, isRTL ? { left: 10 } : { right: 10 }]}
            onPress={() => onToggleFavorite(card.id)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityLabel={`Favori ${card.name}`}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={16}
              color={isFavorite ? WIN_COLORS.danger : '#FFFFFF'}
            />
          </TouchableOpacity>
        ) : null}

        {/* Micro-indicateur WIN LIVE électricité (en bas à gauche de la photo) */}
        {card.powerConfirmed ? (
          <View style={[styles.livePowerDot, isRTL ? { right: 10 } : { left: 10 }]}>
            <Ionicons name="flash" size={11} color="#FDE047" />
            <Text style={styles.livePowerText}>
              {language === 'ar' ? 'كهرباء ON' : 'Courant ON'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* ── Corps épuré (3 lignes max) ── */}
      <View style={styles.body}>
        {/* Ligne 1 : Nom + Note */}
        <View style={[styles.titleRow, isRTL && styles.rowReverse]}>
          <Text
            style={[
              styles.title,
              {
                color: theme.textMain,
                textAlign: isRTL ? 'right' : 'left',
                writingDirection: isTitleArabic ? 'rtl' : 'ltr',
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {card.name}
          </Text>
          {card.rating != null ? (
            <View style={[styles.ratingPill, isRTL && styles.rowReverse]}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={[styles.ratingText, { color: theme.textMain }]}>
                {Number(card.rating).toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Ligne 2 : Ville · Distance + Pastille Ouvert/Fermé */}
        <View style={[styles.metaRow, isRTL && styles.rowReverse]}>
          <View style={[styles.locGroup, isRTL && styles.rowReverse]}>
            <Ionicons name="location-outline" size={13} color={theme.textMuted} />
            <Text
              style={[styles.metaText, { color: theme.textMuted }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {locationText || card.city || ''}
            </Text>
          </View>
          {card.isOpenNow !== null && card.isOpenNow !== undefined ? (
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: card.isOpenNow
                    ? isDark
                      ? 'rgba(16,185,129,0.20)'
                      : '#ECFDF5'
                    : isDark
                    ? 'rgba(239,68,68,0.20)'
                    : '#FEF2F2',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: card.isOpenNow ? WIN_COLORS.success : WIN_COLORS.danger },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: card.isOpenNow ? WIN_COLORS.success : WIN_COLORS.danger },
                ]}
              >
                {card.isOpenNow
                  ? language === 'ar'
                    ? 'مفتوح'
                    : language === 'en'
                    ? 'Open'
                    : 'Ouvert'
                  : language === 'ar'
                  ? 'مغلق'
                  : language === 'en'
                  ? 'Closed'
                  : 'Fermé'}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Ligne 3 : Info forte unique (Promo / Event / Prix) */}
        <View style={[styles.highlightRow, isRTL && styles.rowReverse]}>
          {highlightLine ? (
            <>
              <Ionicons name={highlightLine.icon} size={13} color={highlightLine.color} />
              <Text
                style={[styles.highlightText, { color: highlightLine.color }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {highlightLine.text}
              </Text>
            </>
          ) : (
            <Text style={[styles.highlightText, { color: theme.textMuted }]} numberOfLines={1}>
              {card.loyaltyProgram?.isActive
                ? card.loyaltyProgram.rewardLabel || 'Carte fidélité WIN'
                : ' '}
            </Text>
          )}
        </View>

        {/* ── Barre d'actions compacte + CTA dégradé WIN ── */}
        <View style={[styles.footerRow, isRTL && styles.rowReverse]}>
          <View style={[styles.quickIcons, isRTL && styles.rowReverse]}>
            {hasDirections ? (
              <TouchableOpacity
                style={[
                  styles.circleAction,
                  {
                    backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF',
                  },
                ]}
                onPress={() => onOpenDirections?.(card)}
                accessibilityLabel={`Itinéraire ${card.name}`}
              >
                <Ionicons name="navigate-outline" size={16} color={WIN_COLORS.blue} />
              </TouchableOpacity>
            ) : null}
            {card.whatsapp && onOpenWhatsApp ? (
              <TouchableOpacity
                style={[
                  styles.circleAction,
                  {
                    backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5',
                  },
                ]}
                onPress={() => onOpenWhatsApp(card)}
                accessibilityLabel={`WhatsApp ${card.name}`}
              >
                <Ionicons name="logo-whatsapp" size={16} color={WIN_COLORS.success} />
              </TouchableOpacity>
            ) : card.phone ? (
              <TouchableOpacity
                style={[
                  styles.circleAction,
                  {
                    backgroundColor: isDark ? 'rgba(0,210,255,0.16)' : '#E0F2FE',
                  },
                ]}
                onPress={() => void activityActionService.callVenue(card.phone || undefined, card.name)}
                accessibilityLabel={`Appeler ${card.name}`}
              >
                <Ionicons name="call-outline" size={15} color={WIN_COLORS.cyanDark} />
              </TouchableOpacity>
            ) : hasMenuUrl ? (
              <TouchableOpacity
                style={[
                  styles.circleAction,
                  {
                    backgroundColor: isDark ? 'rgba(147,51,234,0.18)' : '#F3E8FF',
                  },
                ]}
                onPress={() => void Linking.openURL(card.menuPdfUrl!.trim())}
                accessibilityLabel={`Menu ${card.name}`}
              >
                <Ionicons name="restaurant-outline" size={15} color={WIN_COLORS.purple} />
              </TouchableOpacity>
            ) : null}
          </View>

          <LinearGradient
            colors={WIN_GRADIENTS.buttonAccent}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.ctaGradient, isRTL && styles.rowReverse]}
          >
            <Text style={styles.ctaText}>{ctaLabel}</Text>
            <Ionicons
              name={isRTL ? 'arrow-back' : 'arrow-forward'}
              size={13}
              color="#FFFFFF"
            />
          </LinearGradient>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 268,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.10,
    shadowRadius: 14,
    elevation: 4,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  imageContainer: {
    width: '100%',
    height: 148,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    position: 'absolute',
    top: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: 165,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  favGlassBtn: {
    position: 'absolute',
    top: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePowerDot: {
    position: 'absolute',
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.70)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  livePowerText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  body: {
    padding: 13,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  locGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 18,
  },
  highlightText: {
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  quickIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  circleAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaGradient: {
    flex: 1,
    height: 36,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
});

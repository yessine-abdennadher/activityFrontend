/**
 * ChatbotRecommendationCard.tsx
 * Carte enrichie et premium pour afficher une sortie / activité recommandée par l'IA.
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { activityActionService } from '../../../services/activityActionService';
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

  const ctaLabel = language === 'ar' ? 'عرض التفاصيل' : language === 'en' ? 'View details' : 'Voir détails';
  const hasValidImage = Boolean(!imageError && card.imageUrl && typeof card.imageUrl === 'string' && card.imageUrl.trim().startsWith('http'));
  const isTitleArabic = /[\u0600-\u06FF]/.test(card.name || '');

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        },
      ]}
      activeOpacity={0.88}
      onPress={() => onPress?.(card.id)}
      accessibilityRole="button"
      accessibilityLabel={card.name}
    >
      {/* ── Image de couverture avec fallback dégradé ── */}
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
            colors={['#4F46E5', '#0EA5E9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.imagePlaceholder}
          >
            <Ionicons name="compass-outline" size={26} color="#FFFFFF" />
          </LinearGradient>
        )}

        <LinearGradient
          colors={['transparent', 'rgba(15, 23, 42, 0.45)']}
          style={styles.imageGradientOverlay}
        />

        {/* Badge Catégorie */}
        {card.category ? (
          <View style={[styles.categoryBadge, isRTL ? { right: 8 } : { left: 8 }]}>
            <Text style={styles.categoryBadgeText} numberOfLines={1}>{card.category}</Text>
          </View>
        ) : null}

        {/* Badge Promo / Événement (borné en largeur pour ne jamais écraser la catégorie) */}
        {card.promotion?.isPromo ? (
          <View style={[styles.priceBadge, isRTL ? { left: 8, top: 38 } : { right: 8, top: 38 }, { backgroundColor: '#10B981', maxWidth: 126 }]}>
            <Text style={styles.priceBadgeText} numberOfLines={1} ellipsizeMode="tail">
              {card.promotion.promoPrice != null
                ? `${card.promotion.promoPrice} DT${card.promotion.originalPrice != null ? ` (au lieu ${card.promotion.originalPrice})` : ''}`
                : card.promotion.promoLabel || (card.promotion.discountPercent ? `-${card.promotion.discountPercent}%` : 'Promo')}
            </Text>
          </View>
        ) : card.events && card.events.length > 0 ? (
          <View style={[styles.priceBadge, isRTL ? { left: 8, top: 38 } : { right: 8, top: 38 }, { backgroundColor: theme.primary, maxWidth: 116 }]}>
            <Text style={styles.priceBadgeText} numberOfLines={1} ellipsizeMode="tail">
              {card.events[0].title || 'Event'}
            </Text>
          </View>
        ) : null}

        {/* Badge Prix / Budget */}
        {(card.priceMin != null || card.priceMax != null || card.priceLevel) ? (
          <View style={[styles.priceBadge, isRTL ? { left: 8 } : { right: 8 }]}>
            <Text style={styles.priceBadgeText}>
              {card.priceMin != null && card.priceMax != null
                ? `${card.priceMin}-${card.priceMax} DT`
                : card.priceMin != null
                ? `${card.priceMin} DT+`
                : card.priceLevel}
            </Text>
          </View>
        ) : null}
      </View>

      {/* ── Corps des informations ── */}
      <View style={styles.body}>
        <Text
          style={[
            styles.title,
            {
              color: theme.textMain,
              textAlign: isRTL ? 'right' : 'left',
              writingDirection: isTitleArabic ? 'rtl' : 'ltr',
            },
          ]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {card.name}
        </Text>

        {/* Ligne Ville & Évaluation */}
        <View style={[styles.metaRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.metaItem, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Ionicons name="location-outline" size={13} color={theme.primary} />
            <Text
              style={[styles.metaText, { color: theme.textMuted }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {card.address || card.city || ''}
            </Text>
          </View>

          {card.rating != null ? (
            <View style={[styles.ratingBadge, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={[styles.ratingText, { color: theme.textMain }]}>
                {Number(card.rating).toFixed(1)}
                {typeof card.reviewsCount === 'number' && card.reviewsCount > 0 ? ` (${card.reviewsCount})` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Statut Ouvert/Fermé & Distance GPS */}
        {(card.isOpenNow !== null && card.isOpenNow !== undefined) || card.distanceKm != null || card.promotion?.validUntil ? (
          <View style={[styles.amenitiesRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 6 }]}>
            {card.isOpenNow !== null && card.isOpenNow !== undefined ? (
              <View
                style={[
                  styles.amenityPill,
                  {
                    backgroundColor: card.isOpenNow
                      ? isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5'
                      : isDark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 3,
                  },
                ]}
              >
                <Ionicons name="time-outline" size={11} color={card.isOpenNow ? '#059669' : '#DC2626'} />
                <Text style={[styles.amenityText, { color: card.isOpenNow ? '#059669' : '#DC2626' }]}>
                  {card.isOpenNow
                    ? language === 'ar' ? 'مفتوح' : language === 'en' ? 'Open' : 'Ouvert'
                    : language === 'ar' ? 'مغلق' : language === 'en' ? 'Closed' : 'Fermé'}
                </Text>
              </View>
            ) : null}
            {card.distanceKm != null ? (
              <View style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(59,130,246,0.14)' : '#EFF6FF' }]}>
                <Text style={[styles.amenityText, { color: '#2563EB' }]}>
                  {Number(card.distanceKm).toFixed(1)} km
                </Text>
              </View>
            ) : null}
            {card.promotion?.validUntil ? (
              <View style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#ECFDF5' }]}>
                <Text style={[styles.amenityText, { color: '#059669' }]} numberOfLines={1}>
                  {language === 'ar' ? `حتى ${card.promotion.validUntil}` : `Jusqu'au ${card.promotion.validUntil}`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Badges temps réel : Courant confirmé & Fidélité VIP */}
        {(card.powerConfirmed || card.loyaltyProgram?.isActive) && (
          <View style={[styles.amenitiesRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            {card.powerConfirmed ? (
              <View style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5', flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
                <Ionicons name="flash" size={11} color="#059669" />
                <Text style={[styles.amenityText, { color: '#059669' }]}>
                  {language === 'ar' ? 'كهرباء مؤكدة' : language === 'en' ? 'Power on' : 'Courant confirmé'}
                  {typeof card.powerYesVotes === 'number' && card.powerYesVotes > 0 ? ` (${card.powerYesVotes})` : ''}
                </Text>
              </View>
            ) : null}
            {card.loyaltyProgram?.isActive ? (
              <View style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB', flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
                <Ionicons name="ribbon-outline" size={11} color="#D97706" />
                <Text style={[styles.amenityText, { color: '#D97706' }]}>
                  {language === 'ar' ? 'بطاقة VIP' : language === 'en' ? 'VIP Loyalty' : 'Fidélité VIP'}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {/* Tags d'équipements / caractéristiques */}
        {Array.isArray(card.amenities) && card.amenities.length > 0 && (
          <View style={[styles.amenitiesRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            {card.amenities.slice(0, 2).map((amenity, idx) => (
              <View
                key={`amenity-${idx}`}
                style={[
                  styles.amenityPill,
                  { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' },
                ]}
              >
                <Text style={[styles.amenityText, { color: theme.textMuted }]}>
                  {amenity}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Actions 1-Tap : Appel, WhatsApp, Itinéraire GPS, Menu, Favori */}
        {(card.phone || (card.whatsapp && onOpenWhatsApp) || (card.coordinates?.latitude && card.coordinates?.longitude && onOpenDirections) || card.hasMenu || card.menuPdfUrl || onToggleFavorite) && (
          <View style={[styles.amenitiesRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 8 }]}>
            {card.phone ? (
              <TouchableOpacity
                style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(14,165,233,0.16)' : '#F0F9FF', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }]}
                onPress={() => void activityActionService.callVenue(card.phone || undefined, card.name)}
                accessibilityLabel={`Appeler ${card.name}`}
              >
                <Ionicons name="call-outline" size={13} color="#0284C7" />
                <Text style={[styles.amenityText, { color: '#0284C7' }]}>
                  {language === 'ar' ? 'اتصال' : language === 'en' ? 'Call' : 'Appeler'}
                </Text>
              </TouchableOpacity>
            ) : null}
            {card.whatsapp && onOpenWhatsApp ? (
              <TouchableOpacity
                style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }]}
                onPress={() => onOpenWhatsApp(card)}
                accessibilityLabel={`WhatsApp ${card.name}`}
              >
                <Ionicons name="logo-whatsapp" size={13} color="#10B981" />
                <Text style={[styles.amenityText, { color: '#059669' }]}>WhatsApp</Text>
              </TouchableOpacity>
            ) : null}
            {card.coordinates?.latitude && card.coordinates?.longitude && onOpenDirections ? (
              <TouchableOpacity
                style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(59,130,246,0.16)' : '#EFF6FF', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }]}
                onPress={() => onOpenDirections(card)}
                accessibilityLabel={`GPS ${card.name}`}
              >
                <Ionicons name="navigate-outline" size={13} color="#2563EB" />
                <Text style={[styles.amenityText, { color: '#2563EB' }]}>GPS</Text>
              </TouchableOpacity>
            ) : null}
            {(card.hasMenu || card.menuPdfUrl) ? (
              <TouchableOpacity
                style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(139,92,246,0.16)' : '#F5F3FF', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }]}
                onPress={() => {
                  const safeUrl =
                    card.menuPdfUrl && /^https?:\/\//i.test(card.menuPdfUrl.trim())
                      ? card.menuPdfUrl.trim()
                      : null;
                  if (safeUrl) {
                    void Linking.openURL(safeUrl);
                  } else {
                    onPress?.(card.id);
                  }
                }}
                accessibilityLabel={`Menu ${card.name}`}
              >
                <Ionicons name="restaurant-outline" size={13} color="#7C3AED" />
                <Text style={[styles.amenityText, { color: '#7C3AED' }]}>
                  {language === 'ar' ? 'القائمة' : 'Menu'}
                </Text>
              </TouchableOpacity>
            ) : null}
            {onToggleFavorite ? (
              <TouchableOpacity
                style={[styles.amenityPill, { backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#FEF2F2', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }]}
                onPress={() => onToggleFavorite(card.id)}
                accessibilityLabel={`Favori ${card.name}`}
              >
                <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={13} color="#EF4444" />
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {/* Bouton d'action CTA enrichi */}
        <View
          style={[
            styles.ctaButton,
            {
              flexDirection: isRTL ? 'row-reverse' : 'row',
              backgroundColor: `${theme.primary}16`,
              borderColor: `${theme.primary}38`,
            },
          ]}
        >
          <Text style={[styles.ctaText, { color: theme.primary }]}>{ctaLabel}</Text>
          <Ionicons
            name={isRTL ? 'arrow-back' : 'arrow-forward'}
            size={12}
            color={theme.primary}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 230,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
    width: '100%',
    height: 116,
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
  imageGradientOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 40,
  },
  categoryBadge: {
    position: 'absolute',
    top: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  categoryBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  priceBadge: {
    position: 'absolute',
    top: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  priceBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    padding: 12,
    gap: 7,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    minHeight: 36,
    letterSpacing: -0.2,
  },
  metaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaItem: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  ratingBadge: {
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amenitiesRow: {
    flexWrap: 'wrap',
    gap: 4,
  },
  amenityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  amenityText: {
    fontSize: 10,
    fontWeight: '500',
  },
  ctaButton: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '700',
  },
});


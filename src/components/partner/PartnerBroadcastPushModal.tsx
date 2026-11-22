import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS } from '../../theme/colors';
import { getPremiumCardShadow } from '../../utils/partnerTierTheme';
import { PartnerVenuePickerBanner } from './shared/PartnerVenuePickerBanner';
import {
  fetchPartnerPushQuota,
  sendPartnerPushCampaign,
  type PartnerPushQuota,
} from '../../services/partnerService';
import type { PartnerTier, PartnerActivityItem } from '../../types';

export interface PartnerBroadcastPushModalProps {
  visible: boolean;
  onClose: () => void;
  partnerTier: PartnerTier;
  activities: PartnerActivityItem[];
  establishmentName?: string;
  onSuccess?: () => void;
  onOpenUpgrade?: (tier: 'pro' | 'premium') => void;
}

interface PushTemplate {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}

const getPushTemplates = (
  type: 'geo_proximity' | 'event' | 'promo',
  venueName: string
): PushTemplate[] => {
  if (type === 'event') {
    return [
      {
        id: 'live_music',
        label: 'Musique Live & DJ',
        icon: 'musical-notes-outline',
        title: 'Soirée Musique Live ce samedi !',
        body: `Ambiance festive garantie chez ${venueName}. Cocktails, tapas et DJ set. Réservez votre table dès maintenant !`,
      },
      {
        id: 'match_night',
        label: 'Diffusion Match',
        icon: 'football-outline',
        title: 'Grand Match en direct ce soir !',
        body: `Vivez l'ambiance du match sur écran géant chez ${venueName}. Formules supporters et snacks disponibles.`,
      },
      {
        id: 'afterwork',
        label: 'Afterwork Spécial',
        icon: 'wine-outline',
        title: 'Afterwork & Détente dès 18h',
        body: `Décompressez en bonne compagnie chez ${venueName} avec nos planches apéritives et mocktails signatures.`,
      },
    ];
  }

  if (type === 'promo') {
    return [
      {
        id: 'flash_20',
        label: 'Promo Flash -20%',
        icon: 'pricetag-outline',
        title: 'Offre Flash : -20% sur la carte !',
        body: `Profitez de -20% de remise immédiate sur votre commande ce soir chez ${venueName}. Offre limitée !`,
      },
      {
        id: 'duo_offer',
        label: '1 Acheté = 1 Offert',
        icon: 'gift-outline',
        title: 'Offre Duo : 1 acheté = 1 offert !',
        body: `Venez à deux chez ${venueName} : pour un plat ou dessert acheté, le 2ème vous est offert ce week-end.`,
      },
      {
        id: 'lunch_deal',
        label: 'Formule Déjeuner',
        icon: 'restaurant-outline',
        title: 'Formule Express Déjeuner',
        body: `Menu complet entrée + plat du jour à prix doux chez ${venueName}. Idéal pour votre pause midi.`,
      },
    ];
  }

  // Proximité géolocalisée (15 km)
  return [
    {
      id: 'happy_hour',
      label: 'Happy Hour Proximité',
      icon: 'flash-outline',
      title: 'Happy Hour ce soir dès 18h !',
      body: `Vous êtes à proximité ? Rejoignez-nous chez ${venueName} et profitez de réductions exclusives sur nos boissons !`,
    },
    {
      id: 'table_ready',
      label: 'Tables Disponibles',
      icon: 'cafe-outline',
      title: 'Envie d\'une sortie spontanée ?',
      body: `Des tables sont encore disponibles en terrasse chez ${venueName}. Venez savourer un moment agréable près de chez vous.`,
    },
    {
      id: 'sweet_break',
      label: 'Pause Gourmande',
      icon: 'ice-cream-outline',
      title: 'Pause gourmande cet après-midi',
      body: `Cafés d'exception, douceurs artisanales et terrasse accueillante vous attendent chez ${venueName}.`,
    },
  ];
};

export const PartnerBroadcastPushModal: React.FC<PartnerBroadcastPushModalProps> = ({
  visible,
  onClose,
  partnerTier,
  activities,
  establishmentName = 'Votre Établissement',
  onSuccess,
  onOpenUpgrade,
}) => {
  const { isDark, theme } = usePreferences();

  const [loadingQuota, setLoadingQuota] = useState(false);
  const [quota, setQuota] = useState<PartnerPushQuota | null>(null);

  const [campaignType, setCampaignType] = useState<'geo_proximity' | 'event' | 'promo'>(
    partnerTier === 'premium' ? 'event' : 'geo_proximity'
  );
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'lockscreen' | 'inapp'>('lockscreen');
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isPro = partnerTier === 'pro';
  const isPremium = partnerTier === 'premium';
  const isStandard = partnerTier === 'standard' || (!isPro && !isPremium);

  const loadQuota = useCallback(async () => {
    try {
      setLoadingQuota(true);
      setErrorMessage(null);
      const res = await fetchPartnerPushQuota();
      setQuota(res);
    } catch (err: any) {
      console.warn('[PartnerBroadcastPushModal] Erreur chargement quota:', err.message);
    } finally {
      setLoadingQuota(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setBody('');
      setErrorMessage(null);
      setSuccessMessage(null);
      setCampaignType(partnerTier === 'premium' ? 'event' : 'geo_proximity');
      if (activities.length > 0 && !selectedActivityId) {
        setSelectedActivityId(activities[0]?.id || null);
      }
      loadQuota();
    }
  }, [visible, partnerTier, activities, loadQuota]);

  const maxAllowed = isPremium ? 10 : isPro ? 2 : 0;
  const usedCount = quota ? quota.usedThisMonth : 0;
  const remaining = quota ? quota.remainingQuota : Math.max(0, maxAllowed - usedCount);
  const canSend = !isStandard && remaining > 0;

  const linkedActivity = activities.find((a) => a.id === selectedActivityId) || activities[0];
  const linkedVenueName = linkedActivity?.name || establishmentName;
  const templates = getPushTemplates(campaignType, linkedVenueName);

  const handleApplyTemplate = (tpl: PushTemplate) => {
    setTitle(tpl.title);
    setBody(tpl.body);
  };

  const confirmAndSend = async () => {
    try {
      setSending(true);
      setErrorMessage(null);

      const res = await sendPartnerPushCampaign({
        title: title.trim(),
        body: body.trim(),
        campaignType,
        activityId: selectedActivityId,
      });

      setSuccessMessage(
        `Notification diffusée avec succès ! ${res.audienceCount} clients ciblés (${res.deliveredPushCount} pushs mobiles envoyés).`
      );

      // Rafraîchir les quotas
      await loadQuota();

      if (onSuccess) {
        onSuccess();
      }

      setTimeout(() => {
        onClose();
      }, 1600);
    } catch (err: any) {
      console.error('[PartnerBroadcastPushModal] Erreur envoi:', err.message);
      setErrorMessage(err.message || 'Impossible d\'expédier la notification.');
    } finally {
      setSending(false);
    }
  };

  const handleSendPress = () => {
    if (!title.trim()) {
      Alert.alert('Titre requis', 'Veuillez saisir un titre accrocheur pour votre notification.');
      return;
    }
    if (!body.trim()) {
      Alert.alert('Message requis', 'Veuillez rédiger le corps de votre alerte push.');
      return;
    }

    Alert.alert(
      'Confirmer la diffusion ?',
      `Cette campagne sera envoyée immédiatement aux utilisateurs ciblés. Cela consommera 1 crédit sur vos ${remaining} restants ce mois-ci.`,
      [
        { text: 'Modifier', style: 'cancel' },
        {
          text: 'Confirmer et envoyer',
          style: 'default',
          onPress: confirmAndSend,
        },
      ]
    );
  };

  const premiumShadow = getPremiumCardShadow(isDark);

  return (
    <ScrollableModal
      visible={visible}
      onClose={onClose}
      title="Diffuser une Notification Push"
      subtitle={
        isPremium
          ? 'Campagnes ciblées Soirées & Promos (10 par mois)'
          : isPro
            ? 'Notifications géolocalisées Pro (2 par mois)'
            : 'Fonctionnalité réservée aux comptes Pro & Premium'
      }
      height="88%"
    >
      <View style={styles.container}>
        {/* En-tête : Badge Quota & Formule */}
        <View
          style={[
            styles.quotaCard,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100,
              borderColor: isPremium
                ? WIN_COLORS.purple
                : isPro
                  ? WIN_COLORS.blue
                  : WIN_COLORS.slate300,
            },
          ]}
        >
          <View style={styles.quotaHeaderRow}>
            <View style={styles.quotaTitleContainer}>
              <Ionicons
                name={isPremium ? 'sparkles' : isPro ? 'navigate-circle' : 'lock-closed'}
                size={22}
                color={isPremium ? WIN_COLORS.purple : isPro ? WIN_COLORS.blue : WIN_COLORS.slate500}
              />
              <Text
                style={[
                  styles.quotaTierText,
                  { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 },
                ]}
              >
                {isPremium ? 'Formule Premium' : isPro ? 'Formule Pro' : 'Formule Standard'}
              </Text>
            </View>

            <View
              style={[
                styles.quotaPill,
                {
                  backgroundColor: isStandard
                    ? WIN_COLORS.slate200
                    : remaining > 0
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.2)'
                        : '#ECFDF5'
                      : isDark
                        ? 'rgba(239, 68, 68, 0.2)'
                        : '#FEF2F2',
                },
              ]}
            >
              <Text
                style={[
                  styles.quotaPillText,
                  {
                    color: isStandard
                      ? WIN_COLORS.slate700
                      : remaining > 0
                        ? WIN_COLORS.success
                        : WIN_COLORS.danger,
                  },
                ]}
              >
                {isStandard ? '0 / 0 push' : `${remaining} / ${maxAllowed} disponibles`}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.quotaDescription,
              { color: isDark ? WIN_COLORS.slate400 : WIN_COLORS.slate600 },
            ]}
          >
            {isPremium
              ? 'Vous disposez de 10 notifications push par mois ciblées sur vos abonnés, clients de la zone (25 km) et catégories d\'intérêt.'
              : isPro
                ? 'Vous disposez de 2 notifications push géolocalisées par mois envoyées aux utilisateurs situés dans un rayon de 15 km.'
                : 'Passez au palier Pro (2 pushs/mois) ou Premium (10 pushs/mois) pour alerter les utilisateurs à proximité.'}
          </Text>

          {/* Bouton d'upgrade si standard ou quota épuisé */}
          {isStandard && (
            <TouchableOpacity
              style={styles.upgradeBtn}
              onPress={() => {
                onClose();
                onOpenUpgrade?.('pro');
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="rocket-outline" size={16} color={WIN_COLORS.white} />
              <Text style={styles.upgradeBtnText}>Débloquer les Pushs Pro ou Premium</Text>
            </TouchableOpacity>
          )}

          {!isStandard && remaining === 0 && (
            <View style={styles.exhaustedBox}>
              <Ionicons name="alert-circle-outline" size={16} color={WIN_COLORS.warning} />
              <Text style={styles.exhaustedText}>
                Quota mensuel atteint.
                {isPro && (
                  <Text
                    style={styles.exhaustedLink}
                    onPress={() => {
                      onClose();
                      onOpenUpgrade?.('premium');
                    }}
                  >
                    {' '}
                    Passez à Premium pour 10 pushs/mois
                  </Text>
                )}
              </Text>
            </View>
          )}
        </View>

        {/* Message d'erreur ou succès */}
        {errorMessage && (
          <View style={styles.alertError}>
            <Ionicons name="warning-outline" size={18} color={WIN_COLORS.danger} />
            <Text style={styles.alertErrorText}>{errorMessage}</Text>
          </View>
        )}

        {successMessage && (
          <View style={styles.alertSuccess}>
            <Ionicons name="checkmark-circle-outline" size={18} color={WIN_COLORS.success} />
            <Text style={styles.alertSuccessText}>{successMessage}</Text>
          </View>
        )}

        {/* Formulaire de configuration */}
        {canSend && (
          <View style={styles.formSection}>
            {/* ── 1. ÉTABLISSEMENT LIÉ AU PUSH (DESIGN PARTAGÉ OFFICIEL PARTNERVENUEPICKERBANNER) ── */}
            <PartnerVenuePickerBanner
              activities={activities}
              targetActivity={linkedActivity}
              overlineLabel="Établissement lié au push :"
              accentColor={WIN_COLORS.blue}
              fallbackIcon="restaurant"
              theme={theme}
              isDark={isDark}
              onSelectActivity={(act: PartnerActivityItem) => setSelectedActivityId(act._id || act.id || null)}
            />

            {/* 2. Type de Campagne */}
            <Text
              style={[
                styles.fieldLabel,
                { color: isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate700, marginTop: 12 },
              ]}
            >
              Type de Campagne
            </Text>
            <View style={styles.campaignTypeRow}>
              {isPremium && (
                <>
                  <TouchableOpacity
                    style={[
                      styles.typeChip,
                      campaignType === 'event' && styles.typeChipActive,
                      {
                        backgroundColor:
                          campaignType === 'event'
                            ? WIN_COLORS.purple
                            : isDark
                              ? WIN_COLORS.darkSurface
                              : WIN_COLORS.slate100,
                      },
                    ]}
                    onPress={() => setCampaignType('event')}
                  >
                    <Ionicons
                      name="musical-notes-outline"
                      size={14}
                      color={campaignType === 'event' ? WIN_COLORS.white : WIN_COLORS.slate500}
                    />
                    <Text
                      style={[
                        styles.typeChipText,
                        campaignType === 'event' && styles.typeChipTextActive,
                      ]}
                    >
                      Soirée Spéciale
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeChip,
                      campaignType === 'promo' && styles.typeChipActive,
                      {
                        backgroundColor:
                          campaignType === 'promo'
                            ? WIN_COLORS.indigo
                            : isDark
                              ? WIN_COLORS.darkSurface
                              : WIN_COLORS.slate100,
                      },
                    ]}
                    onPress={() => setCampaignType('promo')}
                  >
                    <Ionicons
                      name="pricetag-outline"
                      size={14}
                      color={campaignType === 'promo' ? WIN_COLORS.white : WIN_COLORS.slate500}
                    />
                    <Text
                      style={[
                        styles.typeChipText,
                        campaignType === 'promo' && styles.typeChipTextActive,
                      ]}
                    >
                      Offre Promo Flash
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                style={[
                  styles.typeChip,
                  campaignType === 'geo_proximity' && styles.typeChipActive,
                  {
                    backgroundColor:
                      campaignType === 'geo_proximity'
                        ? WIN_COLORS.blue
                        : isDark
                          ? WIN_COLORS.darkSurface
                          : WIN_COLORS.slate100,
                  },
                ]}
                onPress={() => setCampaignType('geo_proximity')}
              >
                <Ionicons
                  name="navigate-outline"
                  size={14}
                  color={campaignType === 'geo_proximity' ? WIN_COLORS.white : WIN_COLORS.slate500}
                />
                <Text
                  style={[
                    styles.typeChipText,
                    campaignType === 'geo_proximity' && styles.typeChipTextActive,
                  ]}
                >
                  Proximité (15 km)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Modèles d'inspiration rapides (1 tap pour pré-remplir) */}
            <View style={styles.templatesHeaderRow}>
              <View style={styles.templatesTitleBox}>
                <Ionicons name="sparkles" size={13} color={WIN_COLORS.indigo} />
                <Text style={styles.templatesSectionTitle}>Inspirations rapides (1 tap)</Text>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templatesScroll}>
              {templates.map((tpl) => (
                <TouchableOpacity
                  key={tpl.id}
                  style={[
                    styles.templateCard,
                    {
                      backgroundColor: isDark ? WIN_COLORS.darkSurface : '#F8FAFC',
                      borderColor: isDark ? WIN_COLORS.darkBorder : '#E2E8F0',
                    },
                  ]}
                  onPress={() => handleApplyTemplate(tpl)}
                  activeOpacity={0.75}
                >
                  <Ionicons name={tpl.icon} size={14} color={WIN_COLORS.indigo} />
                  <Text style={[styles.templateCardLabel, { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate800 }]}>
                    {tpl.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* 2. Titre de la Notification */}
            <View style={styles.labelHeader}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate700 },
                ]}
              >
                Titre de l'alerte
              </Text>
              <Text
                style={[
                  styles.charCounter,
                  title.length > 40 && { color: WIN_COLORS.warning, fontWeight: '700' },
                ]}
              >
                {title.length}/50
              </Text>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                  borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate300,
                  color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900,
                },
              ]}
              value={title}
              onChangeText={(text) => setTitle(text.slice(0, 50))}
              placeholder="Ex: Soirée Live & Dégustation ce soir dès 19h !"
              placeholderTextColor={WIN_COLORS.slate400}
              maxLength={50}
            />

            {/* 3. Corps du Message */}
            <View style={styles.labelHeader}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate700 },
                ]}
              >
                Message de l'alerte
              </Text>
              <Text
                style={[
                  styles.charCounter,
                  body.length > 120 && { color: WIN_COLORS.warning, fontWeight: '700' },
                ]}
              >
                {body.length}/140
              </Text>
            </View>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                  borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate300,
                  color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900,
                },
              ]}
              value={body}
              onChangeText={(text) => setBody(text.slice(0, 140))}
              placeholder="Ex: Profitez de 20% de remise sur toute notre carte et vibrez au son de notre groupe en live. Réservation conseillée !"
              placeholderTextColor={WIN_COLORS.slate400}
              multiline
              numberOfLines={3}
              maxLength={140}
            />

            {/* 4. Aperçu Réaliste Smartphone avec Sélecteur (Lockscreen vs In-App) */}
            <View style={styles.previewHeaderRowGlobal}>
              <Text
                style={[
                  styles.previewLabel,
                  { color: isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate700 },
                ]}
              >
                Aperçu Réel
              </Text>

              {/* Toggle Lockscreen / In-App */}
              <View
                style={[
                  styles.previewToggleContainer,
                  { backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100 },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.previewToggleBtn,
                    previewTab === 'lockscreen' && styles.previewToggleBtnActive,
                    previewTab === 'lockscreen' && { backgroundColor: theme.primary },
                  ]}
                  onPress={() => setPreviewTab('lockscreen')}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={12}
                    color={previewTab === 'lockscreen' ? WIN_COLORS.white : WIN_COLORS.slate500}
                  />
                  <Text
                    style={[
                      styles.previewToggleBtnText,
                      previewTab === 'lockscreen' && styles.previewToggleBtnTextActive,
                    ]}
                  >
                    Push Verrouillé
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.previewToggleBtn,
                    previewTab === 'inapp' && styles.previewToggleBtnActive,
                    previewTab === 'inapp' && { backgroundColor: theme.primary },
                  ]}
                  onPress={() => setPreviewTab('inapp')}
                >
                  <Ionicons
                    name="notifications-outline"
                    size={12}
                    color={previewTab === 'inapp' ? WIN_COLORS.white : WIN_COLORS.slate500}
                  />
                  <Text
                    style={[
                      styles.previewToggleBtnText,
                      previewTab === 'inapp' && styles.previewToggleBtnTextActive,
                    ]}
                  >
                    Dans l'App
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Rendu 1 : Push Réel sur Écran Verrouillé */}
            {previewTab === 'lockscreen' ? (
              <View
                style={[
                  styles.pushPreviewCard,
                  premiumShadow,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  },
                ]}
              >
                <View style={styles.lockscreenHeader}>
                  <View style={styles.lockscreenBrandLeft}>
                    <View style={styles.lockscreenIconBox}>
                      <Ionicons name="sparkles" size={11} color={WIN_COLORS.white} />
                    </View>
                    <Text style={styles.lockscreenAppName}>HAMLA</Text>
                  </View>
                  <Text style={styles.previewTimeText}>maintenant</Text>
                </View>

                <Text
                  style={[styles.previewPushTitle, { color: isDark ? '#F8FAFC' : '#0F172A' }]}
                  numberOfLines={2}
                >
                  {title.trim() || 'Titre de votre notification'}
                </Text>
                <Text
                  style={[styles.previewPushBody, { color: isDark ? '#CBD5E1' : '#475569' }]}
                  numberOfLines={3}
                >
                  {body.trim() ||
                    'Votre message apparaîtra ici tel que les utilisateurs le verront sur l\'écran verrouillé de leur smartphone...'}
                </Text>
              </View>
            ) : (
              /* Rendu 2 : Carte In-App dans la boîte de notifications */
              <View
                style={[
                  styles.inAppPreviewCard,
                  premiumShadow,
                  {
                    backgroundColor: theme.cardBg,
                    borderColor: theme.primary,
                  },
                ]}
              >
                <View style={styles.inAppHeaderRow}>
                  <View
                    style={[
                      styles.inAppIconCircle,
                      {
                        backgroundColor:
                          campaignType === 'event'
                            ? 'rgba(147, 51, 234, 0.15)'
                            : campaignType === 'promo'
                              ? 'rgba(99, 102, 241, 0.15)'
                              : 'rgba(37, 99, 235, 0.15)',
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        campaignType === 'event'
                          ? 'sparkles'
                          : campaignType === 'promo'
                            ? 'pricetag'
                            : 'megaphone'
                      }
                      size={18}
                      color={
                        campaignType === 'event'
                          ? WIN_COLORS.purple
                          : campaignType === 'promo'
                            ? WIN_COLORS.indigo
                            : WIN_COLORS.blue
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.inAppMetaRow}>
                      <View style={styles.inAppBadge}>
                        <Text style={styles.inAppBadgeText}>{linkedVenueName}</Text>
                      </View>
                      <Text style={styles.previewTimeText}>À l'instant</Text>
                    </View>
                    <Text
                      style={[styles.inAppTitle, { color: theme.textMain }]}
                      numberOfLines={1}
                    >
                      {title.trim() || 'Titre de votre notification'}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.inAppBody, { color: isDark ? '#CBD5E1' : '#475569' }]}
                  numberOfLines={2}
                >
                  {body.trim() || 'Votre message de notification ici...'}
                </Text>

                <View style={styles.inAppCtaRow}>
                  <View style={[styles.inAppCtaPill, { backgroundColor: theme.primary + '18' }]}>
                    <Text style={[styles.inAppCtaText, { color: theme.primary }]}>
                      {campaignType === 'promo' ? 'Voir la promo' : campaignType === 'event' ? 'Voir la soirée' : 'Découvrir'}
                    </Text>
                    <Ionicons name="arrow-forward" size={12} color={theme.primary} />
                  </View>
                </View>
              </View>
            )}

            {/* Légende informative sous la simulation */}
            <View
              style={[
                styles.previewClickableFooter,
                {
                  backgroundColor: isDark
                    ? 'rgba(56, 189, 248, 0.1)'
                    : 'rgba(2, 132, 199, 0.08)',
                  borderColor: isDark
                    ? 'rgba(56, 189, 248, 0.2)'
                    : 'rgba(2, 132, 199, 0.15)',
                },
              ]}
            >
              <Ionicons
                name="open-outline"
                size={14}
                color={isDark ? WIN_COLORS.cyanLight : WIN_COLORS.blue}
              />
              <Text
                style={[
                  styles.previewClickableText,
                  { color: isDark ? WIN_COLORS.cyanLight : WIN_COLORS.blue },
                ]}
                numberOfLines={1}
              >
                Au clic : ouvre directement la fiche « {linkedVenueName} »
              </Text>
            </View>

            {/* Bouton d'action de diffusion avec confirmation */}
            <TouchableOpacity
              style={[
                styles.sendBtn,
                {
                  backgroundColor: isPremium
                    ? WIN_COLORS.purple
                    : isPro
                      ? WIN_COLORS.blue
                      : WIN_COLORS.slate500,
                  opacity: sending || !title.trim() || !body.trim() ? 0.7 : 1,
                },
              ]}
              onPress={handleSendPress}
              disabled={sending || !title.trim() || !body.trim()}
              activeOpacity={0.8}
            >
              {sending ? (
                <ActivityIndicator size="small" color={WIN_COLORS.white} />
              ) : (
                <>
                  <Ionicons name="paper-plane-outline" size={18} color={WIN_COLORS.white} />
                  <Text style={styles.sendBtnText}>
                    Diffuser la Notification ({remaining} crédit{remaining > 1 ? 's' : ''} restant{remaining > 1 ? 's' : ''})
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Mini-historique des campagnes récentes */}
            {Boolean(quota?.history && quota.history.length > 0) && (
              <View style={styles.historySection}>
                <View style={styles.historyHeaderRow}>
                  <Ionicons name="time-outline" size={15} color={WIN_COLORS.slate400} />
                  <Text style={[styles.historySectionTitle, { color: theme.textMuted }]}>
                    Campagnes récentes ce mois-ci
                  </Text>
                </View>

                {quota!.history.slice(0, 3).map((hist, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.historyItemCard,
                      {
                        backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50,
                        borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
                      },
                    ]}
                  >
                    <View style={styles.historyItemMain}>
                      <Text
                        style={[
                          styles.historyItemTitle,
                          { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate800 },
                        ]}
                        numberOfLines={1}
                      >
                        {hist.title}
                      </Text>
                      <Text style={styles.historyItemDate}>
                        {new Date(hist.sentAt).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>

                    <View style={styles.historyAudiencePill}>
                      <Ionicons name="people-outline" size={12} color={WIN_COLORS.blue} />
                      <Text style={styles.historyAudienceText}>
                        {hist.audienceCount} clients
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </View>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  quotaCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  quotaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quotaTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quotaTierText: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
  },
  quotaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  quotaPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
  },
  quotaDescription: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'Inter_400Regular',
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: WIN_COLORS.indigo,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
    gap: 8,
  },
  upgradeBtnText: {
    color: WIN_COLORS.white,
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
  },
  exhaustedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  exhaustedText: {
    color: WIN_COLORS.warning,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  exhaustedLink: {
    textDecorationLine: 'underline',
    fontWeight: '700',
  },
  alertError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 8,
  },
  alertErrorText: {
    color: WIN_COLORS.danger,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    flex: 1,
  },
  alertSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 8,
  },
  alertSuccessText: {
    color: WIN_COLORS.success,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    flex: 1,
  },
  formSection: {
    marginTop: 4,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 6,
  },
  labelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  charCounter: {
    fontSize: 11,
    color: WIN_COLORS.slate400,
    fontFamily: 'Inter_400Regular',
  },
  campaignTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  typeChipActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  typeChipText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: WIN_COLORS.slate600,
  },
  typeChipTextActive: {
    color: WIN_COLORS.white,
    fontFamily: 'Outfit_700Bold',
  },
  templatesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 6,
  },
  templatesTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  templatesSectionTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: WIN_COLORS.indigo,
  },
  templatesScroll: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  templateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 8,
  },
  templateCardLabel: {
    fontSize: 11.5,
    fontFamily: 'Inter_500Medium',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  previewHeaderRowGlobal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  previewLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  previewToggleContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  previewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  previewToggleBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  previewToggleBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: WIN_COLORS.slate500,
  },
  previewToggleBtnTextActive: {
    color: WIN_COLORS.white,
    fontFamily: 'Outfit_700Bold',
  },
  pushPreviewCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
  },
  lockscreenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  lockscreenBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockscreenIconBox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    backgroundColor: WIN_COLORS.indigo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockscreenAppName: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    letterSpacing: 0.5,
    color: WIN_COLORS.indigo,
  },
  previewTimeText: {
    fontSize: 10.5,
    fontFamily: 'Inter_400Regular',
    color: WIN_COLORS.slate400,
  },
  previewPushTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    marginBottom: 4,
  },
  previewPushBody: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: 'Inter_400Regular',
  },
  inAppPreviewCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  inAppHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  inAppIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inAppMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  inAppBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  inAppBadgeText: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    color: WIN_COLORS.indigo,
  },
  inAppTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
  },
  inAppBody: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
    marginBottom: 8,
  },
  inAppCtaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  inAppCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  inAppCtaText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
  },
  previewClickableFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  previewClickableText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    flex: 1,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  sendBtnText: {
    color: WIN_COLORS.white,
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
  },
  historySection: {
    marginTop: 22,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 14,
    gap: 8,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  historySectionTitle: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: 0.3,
  },
  historyItemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  historyItemMain: {
    flex: 1,
    marginRight: 8,
  },
  historyItemTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 2,
  },
  historyItemDate: {
    fontSize: 10.5,
    fontFamily: 'Inter_400Regular',
    color: WIN_COLORS.slate400,
  },
  historyAudiencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  historyAudienceText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: WIN_COLORS.blue,
  },
});

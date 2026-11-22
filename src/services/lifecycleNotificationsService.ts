/**
 * lifecycleNotificationsService.ts
 * Gestionnaire 100% frontend des notifications locales ciblées du cycle de vie (Lifecycle Notifications)
 *
 * Scénarios gérés sans surcharge backend ni tâche cron :
 * 1. Inactivité Partenaire (J+7) : relance automatique si le partenaire ne met pas à jour sa fiche ou n'ouvre pas son espace.
 * 2. Expiration Abonnement Partenaire (J-3 & J-1) : alerte avant le basculement automatique au palier Standard.
 * 3. Ré-engagement Utilisateur (J+5) : invitation à découvrir les soirées et nouveautés en cas d'absence.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Storage } from './storage';
import { getNotificationsEnabled } from './pushNotificationService';

const STORAGE_KEY_LAST_PARTNER_ACTIVE = '@tfarhida_partner_last_active_timestamp';

export type LifecycleReminderType =
  | 'partner_inactivity_7d'
  | 'partner_sub_expiry_3d'
  | 'partner_sub_expiry_1d'
  | 'user_reengagement_5d';

interface LocalizedMessage {
  title: { fr: string; ar: string; en: string };
  body: { fr: string; ar: string; en: string };
}

const LIFECYCLE_MESSAGES: Record<LifecycleReminderType, LocalizedMessage> = {
  partner_inactivity_7d: {
    title: {
      fr: 'Vos clients vous cherchent sur Hamla !',
      ar: 'حرفاؤك يبحثون عنك في هملة !',
      en: 'Your customers are looking for you on Hamla!',
    },
    body: {
      fr: 'Mettez à jour vos événements ou lancez une promo pour booster vos visites et rester en tête d\'affiche.',
      ar: 'قم بتحديث برامجك أو أطلق عرضاً ترويجياً لجذب المزيد من الزوار وتصدر النتائج.',
      en: 'Update your events or launch a promo to boost visits and stay on top.',
    },
  },
  partner_sub_expiry_3d: {
    title: {
      fr: 'Votre abonnement Hamla expire dans 3 jours',
      ar: 'ينتهي اشتراك هملة الخاص بك خلال 3 أيام',
      en: 'Your Hamla subscription expires in 3 days',
    },
    body: {
      fr: 'Renouvelez votre formule Pro ou Premium pour conserver vos diffusions push prioritaires et votre badge vérifié.',
      ar: 'جدد باقتك الاحترافية للحفاظ على إرسال الإشعارات وأولويتك في البحث.',
      en: 'Renew your Pro or Premium plan to keep your priority push campaigns and verified badge.',
    },
  },
  partner_sub_expiry_1d: {
    title: {
      fr: 'Dernier jour avant le retour au statut Standard',
      ar: 'اليوم الأخير قبل العودة للحساب العادي',
      en: 'Last day before switching to Standard plan',
    },
    body: {
      fr: 'Renouvelez dès aujourd\'hui pour ne pas perdre la visibilité boostée et vos diffusions push géociblées.',
      ar: 'جدد اشتراكك اليوم لتفادي فقدان الإشعارات الجغرافية وظهورك المميز.',
      en: 'Renew today to avoid losing boosted visibility and geotargeted push campaigns.',
    },
  },
  user_reengagement_5d: {
    title: {
      fr: 'Envie d\'une sortie mémorable ?',
      ar: 'هل تخطط لخرجة مميزة في تونس؟',
      en: 'Planning a great outing in Tunisia?',
    },
    body: {
      fr: 'Découvrez les soirées live, restaurants tendance et bons plans du moment sélectionnés pour vous sur Hamla !',
      ar: 'اكتشف أفضل السهرات والمطاعم والعروض الترويجية الحصرية على هملة !',
      en: 'Discover live events, trending restaurants, and exclusive deals handpicked for you on Hamla!',
    },
  },
};

function getLocalizedText(
  type: LifecycleReminderType,
  lang: string = 'fr'
): { title: string; body: string } {
  const normalizedLang = lang === 'ar' ? 'ar' : lang === 'en' ? 'en' : 'fr';
  const entry = LIFECYCLE_MESSAGES[type];
  return {
    title: entry.title[normalizedLang] || entry.title.fr,
    body: entry.body[normalizedLang] || entry.body.fr,
  };
}

/**
 * Annule une notification planifiée par son identifiant unique
 */
export async function cancelLifecycleNotification(identifier: LifecycleReminderType): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch (error) {
    console.warn(`[LifecycleNotifications] Impossible d'annuler ${identifier}:`, error);
  }
}

/**
 * Planifie le rappel d'inactivité partenaire (J+7)
 * Appelée dès que le partenaire ouvre son espace ou met à jour un élément (Offre, Fiche, Menu).
 */
export async function resetPartnerInactivityTimer(lang: string = 'fr'): Promise<void> {
  if (Platform.OS === 'web') return;

  const isEnabled = await getNotificationsEnabled();
  if (!isEnabled) return;

  try {
    await cancelLifecycleNotification('partner_inactivity_7d');
    await Storage.setItem(STORAGE_KEY_LAST_PARTNER_ACTIVE, Date.now().toString());

    const { title, body } = getLocalizedText('partner_inactivity_7d', lang);
    const inSevenDaysSeconds = 7 * 24 * 60 * 60; // 7 jours

    await Notifications.scheduleNotificationAsync({
      identifier: 'partner_inactivity_7d',
      content: {
        title,
        body,
        sound: true,
        badge: 1,
        data: {
          type: 'lifecycle',
          action: 'partner_dashboard',
          category: 'partner_inactivity_7d',
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: inSevenDaysSeconds,
      },
    });

    console.log('[LifecycleNotifications] ⏱️ Rappel inactivité partenaire J+7 réarmé.');
  } catch (error) {
    console.warn('[LifecycleNotifications] Erreur planification inactivité partenaire:', error);
  }
}

/**
 * Planifie les rappels d'expiration d'abonnement (J-3 et J-1) si le compte est Pro ou Premium
 */
export async function scheduleSubscriptionExpiryReminders(
  expiresAt: string | Date | null | undefined,
  partnerTier: string = 'standard',
  lang: string = 'fr'
): Promise<void> {
  if (Platform.OS === 'web' || !expiresAt) return;
  if (partnerTier === 'standard' || partnerTier === 'none') {
    // Si déjà standard, annuler les alertes d'expiration
    await cancelLifecycleNotification('partner_sub_expiry_3d');
    await cancelLifecycleNotification('partner_sub_expiry_1d');
    return;
  }

  const isEnabled = await getNotificationsEnabled();
  if (!isEnabled) return;

  try {
    const expiryDate = new Date(expiresAt).getTime();
    const now = Date.now();

    // 1. Rappel J-3 (3 jours avant la date d'expiration)
    const threeDaysBefore = expiryDate - 3 * 24 * 60 * 60 * 1000;
    if (threeDaysBefore > now) {
      await cancelLifecycleNotification('partner_sub_expiry_3d');
      const { title, body } = getLocalizedText('partner_sub_expiry_3d', lang);
      await Notifications.scheduleNotificationAsync({
        identifier: 'partner_sub_expiry_3d',
        content: {
          title,
          body,
          sound: true,
          badge: 1,
          data: {
            type: 'lifecycle',
            action: 'partner_upgrade',
            category: 'partner_sub_expiry_3d',
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(threeDaysBefore),
        },
      });
      console.log('[LifecycleNotifications] 📅 Alerte expiration abonnement J-3 programmée.');
    }

    // 2. Rappel J-1 (1 jour avant la date d'expiration)
    const oneDayBefore = expiryDate - 1 * 24 * 60 * 60 * 1000;
    if (oneDayBefore > now) {
      await cancelLifecycleNotification('partner_sub_expiry_1d');
      const { title, body } = getLocalizedText('partner_sub_expiry_1d', lang);
      await Notifications.scheduleNotificationAsync({
        identifier: 'partner_sub_expiry_1d',
        content: {
          title,
          body,
          sound: true,
          badge: 1,
          data: {
            type: 'lifecycle',
            action: 'partner_upgrade',
            category: 'partner_sub_expiry_1d',
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(oneDayBefore),
        },
      });
      console.log('[LifecycleNotifications] 📅 Alerte expiration abonnement J-1 programmée.');
    }
  } catch (error) {
    console.warn('[LifecycleNotifications] Erreur programmation expiration abonnement:', error);
  }
}

/**
 * Planifie le rappel de ré-engagement utilisateur (J+5)
 * Réinitialisé chaque fois que l'utilisateur lance l'application.
 */
export async function scheduleUserReengagementReminder(lang: string = 'fr'): Promise<void> {
  if (Platform.OS === 'web') return;

  const isEnabled = await getNotificationsEnabled();
  if (!isEnabled) return;

  try {
    await cancelLifecycleNotification('user_reengagement_5d');
    const { title, body } = getLocalizedText('user_reengagement_5d', lang);
    const fiveDaysSeconds = 5 * 24 * 60 * 60; // 5 jours

    await Notifications.scheduleNotificationAsync({
      identifier: 'user_reengagement_5d',
      content: {
        title,
        body,
        sound: true,
        badge: 1,
        data: {
          type: 'lifecycle',
          action: 'explore',
          category: 'user_reengagement_5d',
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: fiveDaysSeconds,
      },
    });

    console.log('[LifecycleNotifications] 🎯 Ré-engagement utilisateur J+5 programmé.');
  } catch (error) {
    console.warn('[LifecycleNotifications] Erreur ré-engagement utilisateur:', error);
  }
}

/**
 * Déclenche une notification test immédiate d'un des scénarios du cycle de vie
 */
export async function triggerLifecycleTestNotification(
  type: LifecycleReminderType,
  lang: string = 'fr'
): Promise<void> {
  if (Platform.OS === 'web') return;

  const { title, body } = getLocalizedText(type, lang);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `[Aperçu Cycle de Vie] ${title}`,
      body,
      sound: true,
      badge: 1,
      data: {
        type: 'lifecycle_test',
        category: type,
      },
    },
    trigger: null, // Immédiat
  });
}

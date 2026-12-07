/**
 * ChatbotOutingPlanCard.tsx
 * Carte timeline chronologique pour afficher les étapes d'un plan de sortie multi-activités.
 */

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { getAppFont } from '../../../theme/typography';
import type { OutingPlanStep } from '../types/chatbot.types';

interface ChatbotOutingPlanCardProps {
  steps: OutingPlanStep[];
  onSelectActivityId?: (id: string) => void;
  onReplaceStep?: (prompt: string) => void;
}

const CATEGORY_LABELS: Record<string, { fr: string; en: string; ar: string; icon: keyof typeof Ionicons.glyphMap }> = {
  cafe: { fr: 'Café', en: 'Coffee', ar: 'قهوة', icon: 'cafe-outline' },
  restaurant: { fr: 'Restaurant', en: 'Restaurant', ar: 'مطعم', icon: 'restaurant-outline' },
  food: { fr: 'Restauration', en: 'Food & Dining', ar: 'مطاعم', icon: 'restaurant-outline' },
  fun: { fr: 'Loisirs & Fun', en: 'Fun & Leisure', ar: 'ترفيه', icon: 'game-controller-outline' },
  gaming: { fr: 'Jeux & Gaming', en: 'Gaming', ar: 'ألعاب', icon: 'game-controller-outline' },
  outdoor: { fr: 'Plein air', en: 'Outdoors', ar: 'هواء طلق', icon: 'leaf-outline' },
  sport: { fr: 'Sport', en: 'Sport', ar: 'رياضة', icon: 'fitness-outline' },
  culture: { fr: 'Culture', en: 'Culture', ar: 'ثقافة', icon: 'film-outline' },
  'bien-etre': { fr: 'Bien-être', en: 'Wellness', ar: 'استجمام', icon: 'water-outline' },
};

export function formatOutingPlanShareText(steps: OutingPlanStep[], language = 'fr'): string {
  const langKey = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  const header =
    langKey === 'ar'
      ? 'برنامج خرجتي على Tfarhida :'
      : langKey === 'en'
      ? 'My Tfarhida Outing Plan:'
      : 'Mon programme de sortie sur Tfarhida :';

  let totalPrice = 0;
  const lines = steps.map((step, idx) => {
    const meta = CATEGORY_LABELS[String(step.category || '').toLowerCase()];
    const catLabel = meta ? meta[langKey] : step.category;
    const actName = step.activity?.name || (langKey === 'ar' ? 'قيد الاختيار' : langKey === 'en' ? 'TBD' : 'À déterminer');
    const city = step.activity?.city ? ` (${step.activity.city})` : '';
    const raw = step.activity?.priceLevel;
    const num = typeof raw === 'number' ? raw : parseFloat(String(raw || '').replace(/[^0-9.]/g, ''));
    if (Number.isFinite(num)) totalPrice += num;
    return `${idx + 1}. ${catLabel} — ${actName}${city}`;
  });

  if (totalPrice > 0) {
    const budgetLine =
      langKey === 'ar'
        ? `الميزانية التقديرية : ~${totalPrice} دينار`
        : langKey === 'en'
        ? `Estimated budget: ~${totalPrice} DT`
        : `Budget estimé : ~${totalPrice} DT`;
    lines.push('', budgetLine);
  }

  return [header, ...lines].join('\n');
}

export const ChatbotOutingPlanCard: React.FC<ChatbotOutingPlanCardProps> = ({
  steps,
  onSelectActivityId,
  onReplaceStep,
}) => {
  const { theme, isDark, language } = usePreferences();
  const isRTL = language === 'ar';

  if (!Array.isArray(steps) || steps.length === 0) return null;

  const langKey = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  const totalPrice = steps.reduce((acc, s) => {
    const raw = s.activity?.priceLevel;
    const num = typeof raw === 'number' ? raw : parseFloat(String(raw || '').replace(/[^0-9.]/g, ''));
    return acc + (Number.isFinite(num) ? num : 0);
  }, 0);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }]}>
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="map-outline" size={16} color={theme.primary} />
          <Text style={[styles.headerTitle, { color: theme.textMain, fontFamily: getAppFont('semibold', true, isRTL) }]}>
            {language === 'ar' ? 'برنامج الخرجة المقترح' : language === 'en' ? 'Suggested Outing Plan' : 'Plan de sortie suggéré'}
          </Text>
        </View>
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 8 }}>
          {totalPrice > 0 && (
            <Text style={{ fontSize: 12, color: theme.primary, fontFamily: getAppFont('semibold', false, isRTL) }}>
              ~{totalPrice} DT
            </Text>
          )}
          <TouchableOpacity
            onPress={() => {
              const message = formatOutingPlanShareText(steps, language);
              void Share.share({ message }).catch(() => {});
            }}
            accessibilityLabel={language === 'ar' ? 'مشاركة البرنامج' : language === 'en' ? 'Share plan' : 'Partager le programme'}
            style={{
              flexDirection: isRTL ? 'row-reverse' : 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: `${theme.primary}15`,
            }}
          >
            <Ionicons name="share-social-outline" size={14} color={theme.primary} />
            <Text style={{ fontSize: 11, color: theme.primary, fontFamily: getAppFont('semibold', false, isRTL) }}>
              {language === 'ar' ? 'مشاركة' : language === 'en' ? 'Share' : 'Partager'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.stepsContainer}>
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const activity = step.activity;
          const meta = CATEGORY_LABELS[String(step.category || '').toLowerCase()];
          const catLabel = meta ? meta[langKey] : step.category;

          return (
            <View key={`step-${idx}`} style={[styles.stepRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={styles.timelineCol}>
                <View style={[styles.stepDot, { backgroundColor: theme.primary }]}>
                  <Text style={styles.stepDotText}>{idx + 1}</Text>
                </View>
                {!isLast && <View style={[styles.stepConnector, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]} />}
              </View>

              <View
                style={[
                  styles.stepContent,
                  {
                    alignItems: isRTL ? 'flex-end' : 'flex-start',
                    marginBottom: isLast ? 0 : 14,
                  },
                ]}
              >
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 4 }}>
                    {meta && <Ionicons name={meta.icon} size={13} color={theme.primary} />}
                    <Text style={[styles.categoryLabel, { color: theme.textMuted, fontFamily: getAppFont('medium', false, isRTL) }]}>
                      {catLabel}
                    </Text>
                  </View>
                  {onReplaceStep && (
                    <TouchableOpacity
                      onPress={() =>
                        onReplaceStep(
                          language === 'ar'
                            ? `بدل الخطوة ${idx + 1}`
                            : language === 'en'
                            ? `Change step ${idx + 1}`
                            : idx === 0
                            ? 'Remplace la première activité'
                            : `Remplace l'étape ${idx + 1}`
                        )
                      }
                      activeOpacity={0.7}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                    >
                      <Ionicons name="swap-horizontal-outline" size={12} color={theme.primary} />
                      <Text style={{ fontSize: 11, color: theme.primary, fontFamily: getAppFont('medium', false, isRTL) }}>
                        {language === 'ar' ? 'تغيير' : language === 'en' ? 'Replace' : 'Remplacer'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {activity ? (
                  <TouchableOpacity
                    style={[styles.activityPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }]}
                    activeOpacity={0.75}
                    onPress={() => activity.id && onSelectActivityId?.(activity.id)}
                  >
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Text style={[styles.activityName, { color: theme.textMain, flex: 1, fontFamily: getAppFont('semibold', false, isRTL) }]} numberOfLines={1}>
                        {activity.name}
                      </Text>
                      {activity.priceLevel ? (
                        <Text style={{ fontSize: 11, color: theme.primary, fontFamily: getAppFont('medium', false, isRTL) }}>
                          {activity.priceLevel}
                        </Text>
                      ) : null}
                    </View>
                    {activity.city ? (
                      <Text style={[styles.activityCity, { color: theme.textMuted, fontFamily: getAppFont('regular', false, isRTL) }]}>
                        {activity.city}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.emptyStepText, { color: theme.textMuted, fontFamily: getAppFont('regular', false, isRTL) }]}>
                    {language === 'ar' ? 'في انتظار الاختيار...' : language === 'en' ? 'To be decided...' : 'À déterminer...'}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginTop: 8,
    marginBottom: 4,
  },
  headerRow: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepsContainer: {
    width: '100%',
  },
  stepRow: {
    alignItems: 'stretch',
    gap: 12,
  },
  timelineCol: {
    alignItems: 'center',
    width: 24,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  stepConnector: {
    width: 2,
    flex: 1,
    marginVertical: 4,
    borderRadius: 1,
  },
  stepContent: {
    flex: 1,
    gap: 4,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  activityPill: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  activityName: {
    fontSize: 14,
    fontWeight: '600',
  },
  activityCity: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyStepText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
});

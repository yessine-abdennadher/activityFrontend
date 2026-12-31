import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Image,
  type ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../context/AppPreferencesContext';
import { useTranslation } from '../hooks/useTranslation';
import { useTopInset } from '../hooks/useTopInset';
import { WIN_COLORS, WIN_GRADIENTS } from '../theme/colors';

interface OnboardingScreenProps {
  onNavigate: (screen: string) => void;
}

interface OnboardingSlide {
  key: 'smart' | 'live' | 'flash' | 'plan';
  badge: string;
  title: string;
  desc: string;
  noteTitle: string;
  noteDesc: string;
  noteIcon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  badgeBgLight: string;
  badgeBgDark: string;
  image: ImageSourcePropType;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onNavigate }) => {
  const { theme, isDark, language } = usePreferences();
  const { t } = useTranslation();
  const topInset = useTopInset();
  const isRTL = language === 'ar';

  const [slide, setSlide] = useState(0);

  const slides: OnboardingSlide[] = [
    {
      key: 'smart',
      badge: t('onbSmartBadge'),
      title: t('onbSmartTitle'),
      desc: t('onbSmartDesc'),
      noteTitle: t('onbSmartNoteTitle'),
      noteDesc: t('onbSmartNoteDesc'),
      noteIcon: 'sparkles-outline',
      accentColor: WIN_COLORS.blue,
      badgeBgLight: '#EFF6FF',
      badgeBgDark: 'rgba(37, 99, 235, 0.22)',
      image: require('../assets/onboarding_smart.webp'),
    },
    {
      key: 'live',
      badge: t('onbLiveBadge'),
      title: t('onbLiveTitle'),
      desc: t('onbLiveDesc'),
      noteTitle: t('onbLiveNoteTitle'),
      noteDesc: t('onbLiveNoteDesc'),
      noteIcon: 'shield-checkmark-outline',
      accentColor: WIN_COLORS.success,
      badgeBgLight: '#ECFDF5',
      badgeBgDark: 'rgba(16, 185, 129, 0.22)',
      image: require('../assets/onboarding_live.webp'),
    },
    {
      key: 'flash',
      badge: t('onbFlashBadge'),
      title: t('onbFlashTitle'),
      desc: t('onbFlashDesc'),
      noteTitle: t('onbFlashNoteTitle'),
      noteDesc: t('onbFlashNoteDesc'),
      noteIcon: 'scan-outline',
      accentColor: WIN_COLORS.purple,
      badgeBgLight: '#F3E8FF',
      badgeBgDark: 'rgba(147, 51, 234, 0.24)',
      image: require('../assets/onboarding_flash.webp'),
    },
    {
      key: 'plan',
      badge: t('onbPlanBadge'),
      title: t('onbPlanTitle'),
      desc: t('onbPlanDesc'),
      noteTitle: t('onbPlanNoteTitle'),
      noteDesc: t('onbPlanNoteDesc'),
      noteIcon: 'map-outline',
      accentColor: WIN_COLORS.cyanDark,
      badgeBgLight: '#E0F2FE',
      badgeBgDark: 'rgba(0, 210, 255, 0.18)',
      image: require('../assets/onboarding_plan.webp'),
    },
  ];

  const current = slides[slide];
  const isLast = slide === slides.length - 1;
  const pageBg = isDark ? theme.bg : WIN_COLORS.white;

  const handleNext = () => {
    if (isLast) {
      onNavigate('home');
    } else {
      setSlide((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (slide > 0) {
      setSlide((prev) => prev - 1);
    } else {
      onNavigate('home');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: pageBg, paddingTop: topInset + 10 }]}>
      {/* Top Bar: Back + Segmented Progress + Skip */}
      <View style={[styles.topBar, isRTL && styles.rowReverse]}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.75}
          style={[
            styles.backBtn,
            {
              backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100,
              borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('back')}
        >
          <Ionicons
            name={isRTL ? 'arrow-forward' : 'arrow-back'}
            size={19}
            color={theme.textMain}
          />
        </TouchableOpacity>

        <View style={[styles.progressRow, isRTL && styles.rowReverse]}>
          {slides.map((item, idx) => {
            const active = idx <= slide;
            return (
              <View
                key={item.key}
                style={[
                  styles.progressSegment,
                  {
                    backgroundColor: active
                      ? current.accentColor
                      : isDark
                      ? 'rgba(255,255,255,0.14)'
                      : WIN_COLORS.slate200,
                  },
                ]}
              />
            );
          })}
        </View>

        {!isLast ? (
          <TouchableOpacity
            onPress={() => onNavigate('home')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[styles.skipText, { color: theme.textMuted }]}>
              {t('onbSkip')}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Main Content */}
      <View style={styles.body}>
        {/* Transparent WebP Hero Illustration */}
        <View style={styles.heroArea}>
          <LinearGradient
            colors={
              isDark
                ? ['rgba(0, 210, 255, 0.12)', 'rgba(147, 51, 234, 0.14)']
                : ['rgba(0, 210, 255, 0.06)', 'rgba(147, 51, 234, 0.07)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroHalo}
          >
            <Image
              source={current.image}
              style={styles.heroImage}
              resizeMode="contain"
              accessibilityLabel={current.badge}
            />
          </LinearGradient>
        </View>

        {/* Pill Badge */}
        <View
          style={[
            styles.badgePill,
            { backgroundColor: isDark ? current.badgeBgDark : current.badgeBgLight },
          ]}
        >
          <Text style={[styles.badgeText, { color: current.accentColor }]}>
            {current.badge}
          </Text>
        </View>

        {/* Title & Subtitle */}
        <Text style={[styles.title, { color: theme.textMain }]}>
          {current.title}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {current.desc}
        </Text>

        {/* Highlight Info Card */}
        <View
          style={[
            styles.noteCard,
            {
              backgroundColor: isDark ? WIN_COLORS.darkCard : WIN_COLORS.slate50,
              borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
            },
          ]}
        >
          <View style={[styles.noteHeader, isRTL && styles.rowReverse]}>
            <Ionicons name={current.noteIcon} size={17} color={current.accentColor} />
            <Text style={[styles.noteTitle, { color: theme.textMain }]}>
              {current.noteTitle}
            </Text>
          </View>
          <Text style={[styles.noteDesc, { color: theme.textMuted }, isRTL && styles.textRight]}>
            {current.noteDesc}
          </Text>
        </View>
      </View>

      {/* Bottom CTA */}
      <View style={styles.footer}>
        {isLast ? (
          <TouchableOpacity
            onPress={handleNext}
            activeOpacity={0.88}
            style={styles.finalBtnWrap}
            accessibilityRole="button"
            accessibilityLabel={t('onbStartBtn')}
          >
            <LinearGradient
              colors={WIN_GRADIENTS.buttonPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.finalBtn, isRTL && styles.rowReverse]}
            >
              <Text style={styles.finalBtnText}>{t('onbStartBtn')}</Text>
              <Ionicons
                name={isRTL ? 'arrow-back' : 'arrow-forward'}
                size={18}
                color={WIN_COLORS.white}
              />
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleNext}
            activeOpacity={0.85}
            style={[
              styles.nextHalo,
              {
                backgroundColor: isDark
                  ? 'rgba(37, 99, 235, 0.22)'
                  : 'rgba(139, 92, 246, 0.16)',
                borderColor: isDark
                  ? 'rgba(0, 210, 255, 0.28)'
                  : 'rgba(139, 92, 246, 0.24)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('next')}
          >
            <LinearGradient
              colors={WIN_GRADIENTS.buttonPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.nextCore}
            >
              <Ionicons
                name={isRTL ? 'arrow-back' : 'arrow-forward'}
                size={24}
                color={WIN_COLORS.white}
              />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 22,
    paddingBottom: 30,
    justifyContent: 'space-between',
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  textRight: {
    textAlign: 'right',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  progressSegment: {
    flex: 1,
    height: 4.5,
    borderRadius: 999,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '700',
    minWidth: 48,
    textAlign: 'right',
  },
  skipPlaceholder: {
    width: 48,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  heroArea: {
    width: '100%',
    height: 256,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  heroHalo: {
    width: 244,
    height: 244,
    borderRadius: 122,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: 236,
    height: 236,
  },
  badgePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 27,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
    letterSpacing: -0.4,
    paddingHorizontal: 6,
  },
  subtitle: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: 12,
  },
  noteCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
    marginTop: 4,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  noteDesc: {
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
  },
  nextHalo: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextCore: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 7,
  },
  finalBtnWrap: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  finalBtn: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  finalBtnText: {
    color: WIN_COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

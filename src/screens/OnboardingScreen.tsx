import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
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
  auroraLight: readonly [string, string, string];
  auroraDark: readonly [string, string, string];
  haloLight: readonly [string, string];
  haloDark: readonly [string, string];
  image: ImageSourcePropType;
}

const RING_SIZE = 78;
const RING_STROKE = 4;
const RING_HALF = RING_SIZE / 2;
const SWIPE_THRESHOLD = 48;

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onNavigate }) => {
  const { theme, isDark, language } = usePreferences();
  const { t } = useTranslation();
  const topInset = useTopInset();
  const isRTL = language === 'ar';

  const [slide, setSlide] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const slideEnter = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0.25)).current;

  const slides: OnboardingSlide[] = useMemo(
    () => [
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
        auroraLight: ['rgba(0, 210, 255, 0.16)', 'rgba(37, 99, 235, 0.08)', 'rgba(255, 255, 255, 0)'],
        auroraDark: ['rgba(0, 210, 255, 0.18)', 'rgba(37, 99, 235, 0.09)', 'rgba(6, 11, 36, 0)'],
        haloLight: ['rgba(0, 210, 255, 0.12)', 'rgba(37, 99, 235, 0.08)'],
        haloDark: ['rgba(0, 210, 255, 0.16)', 'rgba(37, 99, 235, 0.12)'],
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
        auroraLight: ['rgba(16, 185, 129, 0.16)', 'rgba(0, 210, 255, 0.06)', 'rgba(255, 255, 255, 0)'],
        auroraDark: ['rgba(16, 185, 129, 0.18)', 'rgba(0, 210, 255, 0.06)', 'rgba(6, 11, 36, 0)'],
        haloLight: ['rgba(16, 185, 129, 0.12)', 'rgba(245, 158, 11, 0.08)'],
        haloDark: ['rgba(16, 185, 129, 0.16)', 'rgba(245, 158, 11, 0.10)'],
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
        auroraLight: ['rgba(147, 51, 234, 0.15)', 'rgba(251, 113, 133, 0.08)', 'rgba(255, 255, 255, 0)'],
        auroraDark: ['rgba(147, 51, 234, 0.20)', 'rgba(251, 113, 133, 0.09)', 'rgba(6, 11, 36, 0)'],
        haloLight: ['rgba(147, 51, 234, 0.12)', 'rgba(239, 68, 68, 0.08)'],
        haloDark: ['rgba(147, 51, 234, 0.18)', 'rgba(239, 68, 68, 0.10)'],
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
        auroraLight: ['rgba(0, 210, 255, 0.17)', 'rgba(147, 51, 234, 0.08)', 'rgba(255, 255, 255, 0)'],
        auroraDark: ['rgba(0, 210, 255, 0.18)', 'rgba(147, 51, 234, 0.10)', 'rgba(6, 11, 36, 0)'],
        haloLight: ['rgba(0, 210, 255, 0.13)', 'rgba(147, 51, 234, 0.08)'],
        haloDark: ['rgba(0, 210, 255, 0.16)', 'rgba(147, 51, 234, 0.12)'],
        image: require('../assets/onboarding_plan.webp'),
      },
    ],
    [t]
  );

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Gentle continuous levitation on the hero illustration
  useEffect(() => {
    if (reduceMotion) {
      floatAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim, reduceMotion]);

  // Smooth slide transition + circular ring progress update
  // Never drop content opacity to 0 so a cancelled/stalled native animation
  // can never leave the screen blank on Android.
  useEffect(() => {
    const targetProgress = (slide + 1) / 4;
    if (reduceMotion) {
      slideEnter.setValue(1);
      progressAnim.setValue(targetProgress);
      return;
    }

    slideEnter.stopAnimation();
    progressAnim.stopAnimation();
    slideEnter.setValue(0);

    const enterAnim = Animated.timing(slideEnter, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const ringAnim = Animated.timing(progressAnim, {
      toValue: targetProgress,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    enterAnim.start(({ finished }) => {
      if (!finished) {
        slideEnter.setValue(1);
      }
    });
    ringAnim.start();

    return () => {
      enterAnim.stop();
      ringAnim.stop();
    };
  }, [slide, reduceMotion, slideEnter, progressAnim]);

  const current = slides[slide];
  const isLast = slide === slides.length - 1;
  const pageBg = isDark ? theme.bg : WIN_COLORS.white;

  const handleNext = useCallback(() => {
    if (slide >= slides.length - 1) {
      onNavigate('home');
    } else {
      setSlide((prev) => prev + 1);
    }
  }, [slide, slides.length, onNavigate]);

  const handleBack = useCallback(() => {
    if (slide > 0) {
      setSlide((prev) => prev - 1);
    } else {
      onNavigate('home');
    }
  }, [slide, onNavigate]);

  // Native finger swipe support (RTL-aware)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 16 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4,
        onPanResponderRelease: (_, gesture) => {
          const isSwipeNext = isRTL ? gesture.dx > SWIPE_THRESHOLD : gesture.dx < -SWIPE_THRESHOLD;
          const isSwipePrev = isRTL ? gesture.dx < -SWIPE_THRESHOLD : gesture.dx > SWIPE_THRESHOLD;
          if (isSwipeNext) {
            handleNext();
          } else if (isSwipePrev && slide > 0) {
            setSlide((prev) => Math.max(0, prev - 1));
          }
        },
      }),
    [handleNext, isRTL, slide]
  );

  // Two-semicircle animated progress ring (0 -> 100%)
  const rightRotation = progressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-180deg', '0deg', '0deg'],
  });
  const leftRotation = progressAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-180deg', '-180deg', '0deg'],
  });

  const floatTranslateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, -6],
  });
  const enterOpacity = slideEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });
  const enterTranslateY = slideEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });
  const enterScale = slideEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  const ringTrackColor = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(148, 163, 184, 0.25)';

  return (
    <View style={[styles.screen, { backgroundColor: pageBg }]}>
      {/* Adaptive subtle Aurora top veil */}
      <LinearGradient
        colors={isDark ? current.auroraDark : current.auroraLight}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={styles.auroraBg}
        pointerEvents="none"
      />

      <View style={[styles.content, { paddingTop: topInset + 10 }]}>
        {/* Top Bar: Back + Segmented Progress + Skip */}
        <View style={[styles.topBar, isRTL && styles.rowReverse]}>
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.75}
            style={[
              styles.backBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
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

        {/* Swipeable Animated Body */}
        <View style={styles.body} {...panResponder.panHandlers}>
          {/* Floating Transparent WebP Illustration */}
          <Animated.View
            style={[
              styles.heroArea,
              {
                opacity: enterOpacity,
                transform: [{ translateY: floatTranslateY }, { scale: enterScale }],
              },
            ]}
          >
            <LinearGradient
              colors={isDark ? current.haloDark : current.haloLight}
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
          </Animated.View>

          {/* Animated Text & Info Card */}
          <Animated.View
            style={[
              styles.textStack,
              {
                opacity: enterOpacity,
                transform: [{ translateY: enterTranslateY }],
              },
            ]}
          >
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

            <Text style={[styles.title, { color: theme.textMain }]}>
              {current.title}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {current.desc}
            </Text>

            <LinearGradient
              colors={
                isDark
                  ? ['rgba(15, 23, 42, 0.92)', 'rgba(21, 29, 59, 0.90)']
                  : ['rgba(255, 255, 255, 0.96)', 'rgba(248, 250, 252, 0.94)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.noteCard,
                {
                  borderColor: isDark
                    ? 'rgba(255,255,255,0.12)'
                    : `${current.accentColor}26`,
                },
                isRTL && styles.rowReverse,
              ]}
            >
              <View
                style={[
                  styles.noteIconBox,
                  {
                    backgroundColor: isDark ? current.badgeBgDark : current.badgeBgLight,
                  },
                ]}
              >
                <Ionicons name={current.noteIcon} size={20} color={current.accentColor} />
              </View>
              <View style={styles.noteTextCol}>
                <Text
                  style={[
                    styles.noteTitle,
                    { color: theme.textMain },
                    isRTL && styles.textRight,
                  ]}
                >
                  {current.noteTitle}
                </Text>
                <Text
                  style={[
                    styles.noteDesc,
                    { color: theme.textMuted },
                    isRTL && styles.textRight,
                  ]}
                >
                  {current.noteDesc}
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

        {/* Bottom CTA: Animated Progress Ring Button (1-3) / Full Pill (4) */}
        <View style={styles.footer}>
          {isLast ? (
            <TouchableOpacity
              onPress={handleNext}
              activeOpacity={0.88}
              style={styles.finalBtnTouch}
              accessibilityRole="button"
              accessibilityLabel={t('onbStartBtn')}
            >
              <View style={[styles.finalBtn, isRTL && styles.rowReverse]}>
                <LinearGradient
                  colors={WIN_GRADIENTS.buttonAccent}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.finalBtnText}>
                  {t('onbStartBtn')}
                </Text>
                <Ionicons
                  name={isRTL ? 'arrow-back' : 'arrow-forward'}
                  size={19}
                  color="#FFFFFF"
                />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleNext}
              activeOpacity={0.85}
              style={styles.ringTouch}
              accessibilityRole="button"
              accessibilityLabel={t('next')}
            >
              {/* Static grey ring track */}
              <View style={[styles.ringTrack, { borderColor: ringTrackColor }]} />

              {/* Right semicircle animated arc (0% -> 50%) */}
              <View style={styles.ringHalfRight} pointerEvents="none">
                <Animated.View
                  style={[
                    styles.ringHalfRotateRight,
                    { transform: [{ rotate: rightRotation }] },
                  ]}
                >
                  <View
                    style={[
                      styles.ringArcRight,
                      { borderColor: current.accentColor },
                    ]}
                  />
                </Animated.View>
              </View>

              {/* Left semicircle animated arc (50% -> 100%) */}
              <View style={styles.ringHalfLeft} pointerEvents="none">
                <Animated.View
                  style={[
                    styles.ringHalfRotateLeft,
                    { transform: [{ rotate: leftRotation }] },
                  ]}
                >
                  <View
                    style={[
                      styles.ringArcLeft,
                      { borderColor: current.accentColor },
                    ]}
                  />
                </Animated.View>
              </View>

              {/* Inner gradient arrow button */}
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
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    position: 'relative',
  },
  auroraBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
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
    gap: 12,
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
  textStack: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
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
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    gap: 13,
    marginTop: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  noteIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteTextCol: {
    flex: 1,
    gap: 3,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  noteDesc: {
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
  },
  ringTouch: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringTrack: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_HALF,
    borderWidth: RING_STROKE,
  },
  ringHalfRight: {
    position: 'absolute',
    top: 0,
    left: RING_HALF,
    width: RING_HALF,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  ringHalfRotateRight: {
    position: 'absolute',
    top: 0,
    left: -RING_HALF,
    width: RING_SIZE,
    height: RING_SIZE,
  },
  ringArcRight: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_HALF,
    borderWidth: RING_STROKE,
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  ringHalfLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: RING_HALF,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  ringHalfRotateLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: RING_SIZE,
    height: RING_SIZE,
  },
  ringArcLeft: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_HALF,
    borderWidth: RING_STROKE,
    borderRightColor: 'transparent',
    borderTopColor: 'transparent',
    transform: [{ rotate: '45deg' }],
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
  finalBtnTouch: {
    width: '100%',
    alignSelf: 'stretch',
  },
  finalBtn: {
    width: '100%',
    height: 56,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: WIN_COLORS.blue,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    position: 'relative',
  },
  finalBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
});

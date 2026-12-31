import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../context/AppPreferencesContext';
import { useTranslation } from '../../hooks/useTranslation';
import { WIN_COLORS, WIN_GLASS, WIN_GRADIENTS } from '../../theme';

interface WelcomeAuthViewProps {
  onGoToLogin: () => void;
  onGoToSignup: () => void;
  onSkip?: () => void;
  isDark?: boolean;
}

export const WelcomeAuthView: React.FC<WelcomeAuthViewProps> = ({
  onGoToLogin,
  onGoToSignup,
  onSkip,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();
  const { t } = useTranslation();
  const isRTL = language === 'ar';

  const floatA = useRef(new Animated.Value(0)).current;
  const floatB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let animA: Animated.CompositeAnimation | null = null;
    let animB: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!active || reduce) return;

        animA = Animated.loop(
          Animated.sequence([
            Animated.timing(floatA, {
              toValue: 1,
              duration: 2800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(floatA, {
              toValue: 0,
              duration: 2800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );

        animB = Animated.loop(
          Animated.sequence([
            Animated.timing(floatB, {
              toValue: 1,
              duration: 3400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(floatB, {
              toValue: 0,
              duration: 3400,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );

        animA.start();
        animB.start();
      })
      .catch(() => {
        // Fallback statique silencieux
      });

    return () => {
      active = false;
      animA?.stop();
      animB?.stop();
    };
  }, [floatA, floatB]);

  const cardBg = isDark ? WIN_GLASS.surfaceGlassDark : WIN_GLASS.surfaceGlassLight;
  const cardBorder = isDark ? WIN_GLASS.surfaceBorderDark : WIN_GLASS.surfaceBorderLight;
  const pillBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white;
  const pillBorder = isDark ? WIN_GLASS.pillBorderDark : WIN_GLASS.surfaceBorderLight;

  return (
    <View style={styles.container}>
      {/* Top Hero Header: clean icon logo + benefit-driven title & WIN slogan */}
      <View style={styles.headerBlock}>
        <Image
          source={
            isDark
              ? require('../../assets/win_wordmark_dark.webp')
              : require('../../assets/win_wordmark_light.webp')
          }
          style={styles.topLogo}
          resizeMode="contain"
          accessibilityLabel="Logo WIN"
        />
        <Text style={[styles.title, { color: theme.textMain }]}>
          {t('authWelcomeTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {t('authWelcomeSubtitle')}
        </Text>
      </View>

      {/* Centerpiece: Floating Glass Showcase (SMART · LIVE · FLASH · PLAN) */}
      <View style={styles.showcaseWrapper}>
        {/* Floating Pill Top-Right: WIN LIVE Power */}
        <Animated.View
          style={[
            styles.floatingPill,
            isRTL ? styles.floatingTopLeft : styles.floatingTopRight,
            {
              backgroundColor: pillBg,
              borderColor: pillBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
              transform: [
                {
                  translateY: floatA.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-5, 5],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.floatingDot, { backgroundColor: 'rgba(245, 158, 11, 0.16)' }]}>
            <Ionicons name="flash" size={13} color={WIN_COLORS.warning} />
          </View>
          <Text style={[styles.floatingText, { color: theme.textMain }]}>
            {t('authWelcomePowerPill')}
          </Text>
        </Animated.View>

        {/* Central Glass Card */}
        <View
          style={[
            styles.glassCard,
            {
              backgroundColor: cardBg,
              borderColor: cardBorder,
            },
          ]}
        >
          <View style={[styles.cardHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View
              style={[
                styles.cardTitleGroup,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <View style={styles.venueIconBox}>
                <Ionicons name="cafe-outline" size={16} color={WIN_COLORS.cyanDark} />
              </View>
              <Text
                style={[
                  styles.cardTitle,
                  { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' },
                ]}
                numberOfLines={1}
              >
                {t('authWelcomeCardTitle')}
              </Text>
            </View>

            <LinearGradient
              colors={WIN_GRADIENTS.buttonAccent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.flashBadge}
            >
              <Ionicons name="pricetag" size={11} color={WIN_COLORS.white} />
              <Text style={styles.flashBadgeText}>{t('authWelcomeFlashBadge')}</Text>
            </LinearGradient>
          </View>

          <View
            style={[
              styles.liveStatusPill,
              { flexDirection: isRTL ? 'row-reverse' : 'row', alignSelf: isRTL ? 'flex-end' : 'flex-start' },
            ]}
          >
            <Ionicons name="radio" size={13} color={WIN_COLORS.success} />
            <Text style={styles.liveStatusText}>{t('authWelcomeLiveOpen')}</Text>
          </View>

          <View style={[styles.cardFooterRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.metaChip, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="wallet-outline" size={14} color={WIN_COLORS.blue} />
              <Text style={[styles.metaChipText, { color: theme.textMuted }]}>
                {t('authWelcomeSmartBudget')}
              </Text>
            </View>
            <View style={[styles.metaChip, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Ionicons name="navigate-outline" size={14} color={WIN_COLORS.purple} />
              <Text style={[styles.metaChipText, { color: theme.textMuted }]}>
                {t('authWelcomeSmartDistance')}
              </Text>
            </View>
          </View>
        </View>

        {/* Floating Pill Bottom-Left: WIN PLAN */}
        <Animated.View
          style={[
            styles.floatingPill,
            isRTL ? styles.floatingBottomRight : styles.floatingBottomLeft,
            {
              backgroundColor: pillBg,
              borderColor: pillBorder,
              flexDirection: isRTL ? 'row-reverse' : 'row',
              transform: [
                {
                  translateY: floatB.interpolate({
                    inputRange: [0, 1],
                    outputRange: [5, -5],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.floatingDot, { backgroundColor: 'rgba(37, 99, 235, 0.14)' }]}>
            <Ionicons name="map-outline" size={13} color={WIN_COLORS.blue} />
          </View>
          <Text style={[styles.floatingText, { color: theme.textMain }]}>
            {t('authWelcomePlanPill')}
          </Text>
        </Animated.View>
      </View>

      {/* Bottom Action Buttons */}
      <View style={styles.actionsBlock}>
        <TouchableOpacity
          style={[
            styles.createAccountWrapper,
            {
              borderColor: isDark ? WIN_GLASS.pillBorderDark : WIN_COLORS.slate700,
              shadowColor: isDark ? WIN_COLORS.cyanDark : WIN_COLORS.slate900,
            },
          ]}
          onPress={onGoToSignup}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={
              isDark
                ? [WIN_COLORS.blueDark, WIN_COLORS.violetDark]
                : [WIN_COLORS.slate900, WIN_COLORS.slate800]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.createAccountBtn}
          >
            <Text style={styles.createAccountText}>{t('authWelcomeCreateAccount')}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.loginBtn,
            {
              backgroundColor: isDark ? WIN_GLASS.surfaceGlassDark : WIN_GLASS.surfaceGlassLight,
              borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.22)',
            },
          ]}
          onPress={onGoToLogin}
          activeOpacity={0.85}
        >
          <Text style={[styles.loginText, { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 }]}>
            {t('authWelcomeLogin')}
          </Text>
        </TouchableOpacity>

        {onSkip && (
          <TouchableOpacity onPress={onSkip} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: theme.textMuted }]}>{t('authWelcomeGuest')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  headerBlock: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  topLogo: {
    width: 136,
    height: 56,
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 8,
    textAlign: 'center',
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '600',
    paddingHorizontal: 10,
  },
  showcaseWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
  },
  glassCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    paddingVertical: 22,
    gap: 14,
    shadowColor: WIN_COLORS.blueDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
  },
  cardHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitleGroup: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  venueIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 210, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
  },
  flashBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  flashBadgeText: {
    color: WIN_COLORS.white,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  liveStatusPill: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.13)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  liveStatusText: {
    color: WIN_COLORS.success,
    fontSize: 12,
    fontWeight: '800',
  },
  cardFooterRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  metaChip: {
    alignItems: 'center',
    gap: 6,
  },
  metaChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  floatingPill: {
    position: 'absolute',
    zIndex: 10,
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: WIN_COLORS.slate900,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  floatingTopRight: {
    top: 0,
    right: 6,
  },
  floatingTopLeft: {
    top: 0,
    left: 6,
  },
  floatingBottomLeft: {
    bottom: 0,
    left: 6,
  },
  floatingBottomRight: {
    bottom: 0,
    right: 6,
  },
  floatingDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingText: {
    fontSize: 12,
    fontWeight: '800',
  },
  actionsBlock: {
    width: '100%',
    gap: 12,
  },
  createAccountWrapper: {
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 6,
  },
  createAccountBtn: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createAccountText: {
    fontSize: 16,
    fontWeight: '800',
    color: WIN_COLORS.white,
    letterSpacing: 0.2,
  },
  loginBtn: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});

import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS } from '../../theme';

interface AuthHeaderProps {
  onBack?: () => void;
  backLabel?: string;
  isDark?: boolean;
  hideLogo?: boolean;
  logoProgress?: Animated.Value;
  variant?: 'full' | 'controlsOnly' | 'logoOnly';
}

const LANG_ORDER: ('fr' | 'ar' | 'en')[] = ['fr', 'ar', 'en'];

export const AuthHeader: React.FC<AuthHeaderProps> = ({
  onBack,
  backLabel = 'Retour',
  isDark = false,
  hideLogo = false,
  logoProgress,
  variant = 'full',
}) => {
  const { language, setLanguage } = usePreferences();
  const isRTL = language === 'ar';

  const handleCycleLanguage = () => {
    const currentIdx = LANG_ORDER.indexOf(language as 'fr' | 'ar' | 'en');
    const nextLang = LANG_ORDER[(currentIdx + 1) % LANG_ORDER.length];
    setLanguage(nextLang);
  };

  const controlBg = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.72)';
  const controlBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(15, 23, 42, 0.08)';
  const controlColor = isDark ? WIN_COLORS.white : WIN_COLORS.slate900;

  if (variant === 'logoOnly') {
    if (hideLogo) return null;
    return (
      <View style={styles.logoOnlyContainer}>
        <Animated.View
          style={
            logoProgress
              ? {
                opacity: logoProgress,
                transform: [
                  {
                    translateY: logoProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [28, 0],
                    }),
                  },
                  {
                    scale: logoProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1.32, 1],
                    }),
                  },
                ],
              }
              : undefined
          }
        >
          <Image
            source={
              isDark
                ? require('../../assets/win_wordmark_dark.webp')
                : require('../../assets/win_wordmark_light.webp')
            }
            style={styles.logoImage}
            resizeMode="contain"
            accessibilityLabel="Logo WIN"
          />
        </Animated.View>
      </View>
    );
  }

  return (
    <View
      pointerEvents={variant === 'controlsOnly' ? 'box-none' : 'auto'}
      style={[
        styles.header,
        variant === 'controlsOnly' && styles.controlsOverlay,
        variant === 'full' && !hideLogo && styles.headerWithLogo,
        isRTL && styles.headerRTL,
      ]}
    >
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.75}
          style={[styles.iconButton, { backgroundColor: controlBg, borderColor: controlBorder }]}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={isRTL ? 'chevron-forward' : 'chevron-back'}
            size={20}
            color={controlColor}
          />
        </TouchableOpacity>
      ) : (
        <View style={styles.spacer} />
      )}

      {variant === 'full' ? (
        <View style={styles.brandBadge}>
          {!hideLogo && (
            <Animated.View
              style={
                logoProgress
                  ? {
                    opacity: logoProgress,
                    transform: [
                      {
                        translateY: logoProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [28, 0],
                        }),
                      },
                      {
                        scale: logoProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1.32, 1],
                        }),
                      },
                    ],
                  }
                  : undefined
              }
            >
              <Image
                source={
                  isDark
                    ? require('../../assets/win_wordmark_dark.webp')
                    : require('../../assets/win_wordmark_light.webp')
                }
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityLabel="Logo WIN"
              />
            </Animated.View>
          )}
        </View>
      ) : (
        <View pointerEvents="none" style={styles.spacer} />
      )}

      <TouchableOpacity
        onPress={handleCycleLanguage}
        activeOpacity={0.75}
        style={[styles.langPill, { backgroundColor: controlBg, borderColor: controlBorder }]}
        accessibilityRole="button"
        accessibilityLabel={`Langue : ${language.toUpperCase()}`}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={[styles.langText, { color: controlColor }]}>
          {language.toUpperCase()}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 6,
    zIndex: 20,
  },
  headerWithLogo: {
    paddingBottom: 8,
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  logoOnlyContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 55,
    paddingBottom: 8,
  },
  headerRTL: {
    flexDirection: 'row-reverse',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 40,
    height: 40,
  },
  brandBadge: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 55,
  },
  logoImage: {
    width: 144,
    height: 60,
  },
  langPill: {
    minWidth: 40,
    height: 32,
    marginTop: 4,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});

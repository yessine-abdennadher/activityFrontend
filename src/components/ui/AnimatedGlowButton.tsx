import React, { useEffect, useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS, WIN_GRADIENTS } from '../../theme/colors';

interface AnimatedGlowButtonProps {
  title: string;
  subtitle?: string;
  onPress: () => void;
  icon?: React.ReactNode;
}

export const AnimatedGlowButton: React.FC<AnimatedGlowButtonProps> = ({
  title,
  subtitle,
  onPress,
  icon,
}) => {
  const { isDark, language } = usePreferences();
  const isRTL = language === 'ar';

  const [reduceMotion, setReduceMotion] = useState(false);
  const pressScale = useRef(new Animated.Value(1)).current;
  const orbRotate = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    if (reduceMotion) {
      orbRotate.setValue(0);
      return;
    }
    const rotateLoop = Animated.loop(
      Animated.timing(orbRotate, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    rotateLoop.start();
    return () => rotateLoop.stop();
  }, [orbRotate, reduceMotion]);

  const spin = orbRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handlePressIn = () => {
    Animated.spring(pressScale, { toValue: 0.97, speed: 50, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, { toValue: 1, speed: 30, bounciness: 6, useNativeDriver: true }).start();
  };

  const bgColors: readonly [string, string] = isDark
    ? ['rgba(15, 23, 42, 0.94)', 'rgba(21, 29, 59, 0.94)']
    : ['rgba(255, 255, 255, 0.96)', 'rgba(245, 243, 255, 0.94)'];

  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(139, 92, 246, 0.18)';

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.94}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <Animated.View
        style={[
          styles.shadowWrap,
          {
            shadowColor: isDark ? '#000000' : '#4F46E5',
            shadowOpacity: isDark ? 0.35 : 0.16,
            transform: [{ scale: pressScale }],
          },
        ]}
      >
        <LinearGradient
          colors={bgColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, { borderColor }]}
        >
          <View style={[styles.contentRow, isRTL && styles.rowReverse]}>
            {/* Subtle glowing 3D iridescent orb */}
            <View
              style={[
                styles.orbOuter,
                {
                  backgroundColor: isDark ? '#1E293B' : WIN_COLORS.white,
                  borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(139, 92, 246, 0.25)',
                },
              ]}
            >
              <Animated.View style={[styles.orbSpin, { transform: [{ rotate: spin }] }]}>
                {icon ? (
                  icon
                ) : (
                  <Image
                    source={require('../../assets/win_iridescent_orb.jpg')}
                    style={styles.orbImage}
                    resizeMode="cover"
                  />
                )}
              </Animated.View>
            </View>

            {/* Clean title + concise subtitle */}
            <View style={styles.textCol}>
              <View style={[styles.titleRow, isRTL && styles.rowReverse]}>
                <Text
                  style={[
                    styles.title,
                    { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 },
                  ]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                <View
                  style={[
                    styles.smartBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(0, 210, 255, 0.16)'
                        : 'rgba(37, 99, 235, 0.10)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.smartBadgeText,
                      { color: isDark ? WIN_COLORS.cyanLight : WIN_COLORS.blue },
                    ]}
                  >
                    SMART
                  </Text>
                </View>
              </View>

              {Boolean(subtitle) && (
                <Text
                  style={[
                    styles.subtitle,
                    {
                      color: isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate600,
                      textAlign: isRTL ? 'right' : 'left',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {subtitle}
                </Text>
              )}
            </View>

            {/* Gradient primary CTA arrow button */}
            <LinearGradient
              colors={WIN_GRADIENTS.buttonPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.arrowCircle}
            >
              <Ionicons
                name={isRTL ? 'arrow-back' : 'arrow-forward'}
                size={18}
                color={WIN_COLORS.white}
              />
            </LinearGradient>
          </View>
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 18,
    elevation: 6,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  orbOuter: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  orbSpin: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbImage: {
    width: 48,
    height: 48,
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  smartBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  smartBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
});

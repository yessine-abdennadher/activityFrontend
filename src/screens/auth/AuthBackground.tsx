import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { WIN_GLASS, WIN_GRADIENTS } from '../../theme';

interface AuthBackgroundProps {
  isDark?: boolean;
  children?: React.ReactNode;
}

export const AuthBackground: React.FC<AuthBackgroundProps> = ({ isDark = false, children }) => {
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let animA: Animated.CompositeAnimation | null = null;
    let animB: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (!active || reduceMotion) return;

        animA = Animated.loop(
          Animated.sequence([
            Animated.timing(driftA, {
              toValue: 1,
              duration: 9500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(driftA, {
              toValue: 0,
              duration: 9500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );

        animB = Animated.loop(
          Animated.sequence([
            Animated.timing(driftB, {
              toValue: 1,
              duration: 12000,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(driftB, {
              toValue: 0,
              duration: 12000,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );

        animA.start();
        animB.start();
      })
      .catch(() => {
        // Fallback statique silencieux si ReduceMotion indisponible
      });

    return () => {
      active = false;
      animA?.stop();
      animB?.stop();
    };
  }, [driftA, driftB]);

  const veilATransform = {
    transform: [
      { translateX: driftA.interpolate({ inputRange: [0, 1], outputRange: [-10, 16] }) },
      { translateY: driftA.interpolate({ inputRange: [0, 1], outputRange: [-8, 12] }) },
      { scale: driftA.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1.16] }) },
    ],
  };

  const veilBTransform = {
    transform: [
      { translateX: driftB.interpolate({ inputRange: [0, 1], outputRange: [14, -14] }) },
      { translateY: driftB.interpolate({ inputRange: [0, 1], outputRange: [-6, 10] }) },
      { scale: driftB.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1.15] }) },
    ],
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={isDark ? WIN_GRADIENTS.headerDark : WIN_GRADIENTS.headerLight}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View pointerEvents="none" style={styles.effectsLayer}>
          {/* Full-bleed Aurora Veil A (Cyan -> Transparent, zero hard edges) */}
          <Animated.View style={[StyleSheet.absoluteFill, veilATransform]}>
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(0, 210, 255, 0.22)', 'rgba(0, 210, 255, 0.05)', 'rgba(0, 210, 255, 0)']
                  : ['rgba(0, 210, 255, 0.20)', 'rgba(56, 189, 248, 0.06)', 'rgba(56, 189, 248, 0)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 0.85, y: 0.65 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          {/* Full-bleed Aurora Veil B (Violet -> Transparent, zero hard edges) */}
          <Animated.View style={[StyleSheet.absoluteFill, veilBTransform]}>
            <LinearGradient
              colors={
                isDark
                  ? ['rgba(147, 51, 234, 0.24)', 'rgba(124, 58, 237, 0.07)', 'rgba(124, 58, 237, 0)']
                  : ['rgba(192, 132, 252, 0.26)', 'rgba(147, 51, 234, 0.07)', 'rgba(147, 51, 234, 0)']
              }
              start={{ x: 1, y: 0.05 }}
              end={{ x: 0.15, y: 0.72 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          {/* Soft Coral warmth wash on light mode */}
          {!isDark && (
            <LinearGradient
              colors={['rgba(253, 164, 175, 0.20)', 'rgba(255, 209, 186, 0.06)', 'rgba(255, 255, 255, 0)']}
              start={{ x: 0.05, y: 0.28 }}
              end={{ x: 0.9, y: 0.9 }}
              style={StyleSheet.absoluteFill}
            />
          )}

          {/* Crisp subtle white vignette near top for silky logo readability */}
          <LinearGradient
            colors={
              isDark
                ? ['rgba(6, 11, 36, 0.18)', 'rgba(6, 11, 36, 0)']
                : ['rgba(255, 255, 255, 0.30)', 'rgba(255, 255, 255, 0)']
            }
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 0.42 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Delicate Contour Arches */}
          <View style={[styles.waveCircle, styles.wave1, isDark && styles.darkWave]} />
          <View style={[styles.waveCircle, styles.wave2, isDark && styles.darkWave]} />
          <View style={[styles.waveCircle, styles.wave3, isDark && styles.darkWave]} />
          <View style={[styles.waveCircle, styles.wave4, isDark && styles.darkWave]} />
          <View style={[styles.waveCircle, styles.wave5, isDark && styles.darkWave]} />
        </View>

        {children}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
  },
  gradient: {
    flex: 1,
  },
  effectsLayer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    alignItems: 'center',
  },
  waveCircle: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: WIN_GLASS.pillBorderLight,
  },
  darkWave: {
    borderColor: WIN_GLASS.pillBgDark,
  },
  wave1: {
    top: -120,
    width: 320,
    height: 320,
  },
  wave2: {
    top: -160,
    width: 440,
    height: 440,
  },
  wave3: {
    top: -200,
    width: 560,
    height: 560,
  },
  wave4: {
    top: -240,
    width: 680,
    height: 680,
  },
  wave5: {
    top: -280,
    width: 800,
    height: 800,
  },
});

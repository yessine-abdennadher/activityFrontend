import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Text, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../context/AppPreferencesContext';
import { useTranslation } from '../hooks/useTranslation';

interface SplashScreenProps {
  onNavigate: (screen: string) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onNavigate }) => {
  const { theme } = usePreferences();
  const { t } = useTranslation();
  const logoScale = useRef(new Animated.Value(0.72)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentOffset = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, useNativeDriver: true, damping: 12, stiffness: 100 }),
      Animated.timing(contentOpacity, { toValue: 1, duration: 550, delay: 180, useNativeDriver: true }),
      Animated.timing(contentOffset, { toValue: 0, duration: 550, delay: 180, useNativeDriver: true }),
    ]);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, { toValue: 1.045, duration: 1100, useNativeDriver: true }),
        Animated.timing(logoScale, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ]),
    );
    const animation = Animated.sequence([entrance, pulse]);
    animation.start();
    return () => {
      animation.stop();
    };
  }, [contentOffset, contentOpacity, logoScale]);

  return (
    <LinearGradient colors={theme.accentGradient} style={styles.splash}>
      <View pointerEvents="none" style={styles.orbitLarge} />
      <View pointerEvents="none" style={styles.orbitSmall} />
      <Animated.View style={[styles.splashLogoWrap, { transform: [{ scale: logoScale }] }]}>
        <Image
          source={require('../assets/logo.webp')}
          style={styles.logo}
          accessibilityLabel="Logo WIN"
          accessible
        />
      </Animated.View>
      <Animated.View style={[styles.content, { opacity: contentOpacity, transform: [{ translateY: contentOffset }] }]}>
        <Text style={styles.splashTitle}>WIN</Text>
        <Text style={styles.splashTagline}>{t('tagline')}</Text>
        <Text style={styles.splashSub}>{t('subtitle')}</Text>
        <TouchableOpacity
          style={styles.splashButton}
          onPress={() => onNavigate('onboarding')}
          accessibilityRole="button"
        >
          <Text style={[styles.splashButtonText, { color: theme.headerBg }]}>{t('next')}</Text>
          <Ionicons name="arrow-forward" size={18} color={theme.headerBg} />
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  splashLogoWrap: {
    width: 158,
    height: 158,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logo: {
    width: 142,
    height: 142,
    resizeMode: 'contain',
  },
  orbitLarge: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  orbitSmall: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  splashTitle: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: 3,
  },
  splashTagline: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 6,
  },
  splashSub: {
    color: '#E0F2FE',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  splashButton: {
    backgroundColor: '#FFFFFF',
    minHeight: 54,
    minWidth: 200,
    borderRadius: 27,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 36,
  },
  splashButtonText: {
    fontSize: 16,
    fontWeight: '900',
  },
});

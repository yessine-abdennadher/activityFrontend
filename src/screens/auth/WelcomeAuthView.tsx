import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS, WIN_GRADIENTS } from '../../theme';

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
  const isRTL = language === 'ar';

  const titleText =
    language === 'ar'
      ? 'مرحباً بك في تفرهيدة'
      : language === 'en'
        ? 'Welcome to Tfarhida'
        : 'Bienvenue sur Tfarhida';

  const subtitleText =
    language === 'ar'
      ? 'اكتشف أفضل المقاهي والمطاعم والأنشطة الترفيهية في تونس بسهولة.'
      : language === 'en'
        ? 'Discover and book the best outings, cafes and activities in Tunisia.'
        : 'Découvrez les meilleurs cafés, restaurants et sorties près de chez vous en Tunisie.';

  const createLabel =
    language === 'ar'
      ? 'إنشاء حساب'
      : language === 'en'
        ? 'Create Account'
        : 'Créer un compte';

  const loginLabel =
    language === 'ar' ? 'تسجيل الدخول' : language === 'en' ? 'Log In' : 'Se connecter';

  const skipLabel =
    language === 'ar'
      ? 'المتابعة كزائر'
      : language === 'en'
        ? 'Continue as guest'
        : "Continuer en tant qu'invité";

  return (
    <View style={styles.container}>
      {/* Top Header Block */}
      <View style={styles.headerBlock}>
        <Text style={[styles.title, { color: theme.textMain }]}>{titleText}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitleText}</Text>
      </View>

      {/* Centerpiece Hero Visual */}
      <View style={styles.centerpiece}>
        <View
          style={[
            styles.brandHeroCard,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.72)',
              borderColor: isDark ? WIN_COLORS.darkBorder : 'rgba(2, 132, 199, 0.22)',
              shadowColor: WIN_COLORS.cyanDark,
            },
          ]}
        >
          <Image
            source={require('../../assets/logo.png')}
            style={styles.heroLogo}
            resizeMode="contain"
          />
          <View
            style={[
              styles.taglineBadge,
              {
                backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
                borderColor: isDark ? WIN_COLORS.darkBorder : 'rgba(2, 132, 199, 0.16)',
                flexDirection: isRTL ? 'row-reverse' : 'row',
              },
            ]}
          >
            <Ionicons name="sparkles" size={14} color={WIN_COLORS.cyanDark} />
            <Text style={[styles.taglineText, { color: isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark }]}>
              TFARHIDA · SORTIES & BONS PLANS
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom Action Buttons */}
      <View style={styles.actionsBlock}>
        <TouchableOpacity
          style={styles.createAccountWrapper}
          onPress={onGoToSignup}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={WIN_GRADIENTS.buttonAccent}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.createAccountBtn}
          >
            <Text style={styles.createAccountText}>{createLabel}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.loginBtn,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.86)',
              borderColor: isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(2, 132, 199, 0.28)',
            },
          ]}
          onPress={onGoToLogin}
          activeOpacity={0.85}
        >
          <Text style={[styles.loginText, { color: isDark ? WIN_COLORS.white : WIN_COLORS.slate900 }]}>
            {loginLabel}
          </Text>
        </TouchableOpacity>

        {onSkip && (
          <TouchableOpacity onPress={onSkip} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={[styles.skipText, { color: theme.textMuted }]}>{skipLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 36,
    justifyContent: 'space-between',
  },
  headerBlock: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    fontWeight: '500',
  },
  centerpiece: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  brandHeroCard: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  heroLogo: {
    width: 116,
    height: 116,
  },
  taglineBadge: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },
  taglineText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  actionsBlock: {
    width: '100%',
    gap: 12,
  },
  createAccountWrapper: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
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

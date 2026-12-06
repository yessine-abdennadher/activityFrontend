import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS, WIN_GRADIENTS } from '../../theme';
import { SocialAuthRow } from './SocialAuthRow';
import { InlineToast } from '../../components/ui/Toast';

interface LoginViewProps {
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  onGooglePress: () => void;
  googleLoading: boolean;
  onSwitchToSignup: () => void;
  onForgotPassword: () => void;
  authError: string | null;
  authSuccess: string | null;
  onClearError: () => void;
  isDark?: boolean;
}

export const LoginView: React.FC<LoginViewProps> = ({
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
  isLoading,
  onGooglePress,
  googleLoading,
  onSwitchToSignup,
  onForgotPassword,
  authError,
  authSuccess,
  onClearError,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();
  const isRTL = language === 'ar';
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const accentColor = isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark;
  const inputBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50;
  const inputBorder = isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            borderTopWidth: isDark ? 1 : 0,
          },
        ]}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.title, { color: theme.textMain }]}>
            {language === 'ar'
              ? 'مرحباً بعودتك'
              : language === 'en'
                ? 'Welcome Back'
                : 'Bon retour'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'سجل الدخول لاكتشاف أفضل الأماكن والعروض القريبة منك.'
              : language === 'en'
                ? 'Sign in to continue exploring the best outings and deals.'
                : 'Connectez-vous pour retrouver vos sorties, favoris et bons plans.'}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: inputBg,
                  borderColor: inputBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'البريد الإلكتروني' : language === 'en' ? 'Enter email' : 'Adresse email'}
                placeholderTextColor={theme.textSub}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: inputBg,
                  borderColor: inputBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'كلمة المرور' : language === 'en' ? 'Password' : 'Mot de passe'}
                placeholderTextColor={theme.textSub}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.optionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TouchableOpacity
              style={[styles.rememberRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.checkbox,
                  { borderColor: theme.textSub },
                  rememberMe && { backgroundColor: accentColor, borderColor: accentColor },
                ]}
              >
                {rememberMe && <Ionicons name="checkmark" size={13} color={WIN_COLORS.white} />}
              </View>
              <Text style={[styles.rememberText, { color: theme.textMuted }]}>
                {language === 'ar'
                  ? 'تذكرني'
                  : language === 'en'
                    ? 'Remember me'
                    : 'Se souvenir de moi'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={onForgotPassword} activeOpacity={0.7}>
              <Text style={[styles.forgotText, { color: accentColor }]}>
                {language === 'ar'
                  ? 'نسيت كلمة المرور؟'
                  : language === 'en'
                    ? 'Forgot password?'
                    : 'Mot de passe oublié ?'}
              </Text>
            </TouchableOpacity>
          </View>

          {authError && (
            <InlineToast
              message={authError}
              type="error"
              title={language === 'ar' ? 'خطأ' : language === 'en' ? 'Login error' : 'Erreur de connexion'}
              onClose={onClearError}
            />
          )}
          {authSuccess && (
            <InlineToast
              message={authSuccess}
              type="success"
              title={language === 'ar' ? 'تم بنجاح' : language === 'en' ? 'Welcome!' : 'Bienvenue !'}
              onClose={() => {}}
            />
          )}

          <TouchableOpacity
            onPress={onSubmit}
            disabled={isLoading || googleLoading}
            activeOpacity={0.85}
            style={styles.submitWrapper}
          >
            <LinearGradient
              colors={WIN_GRADIENTS.buttonAccent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientBtn}
            >
              {isLoading ? (
                <ActivityIndicator color={WIN_COLORS.white} />
              ) : (
                <Text style={styles.submitBtnText}>
                  {language === 'ar' ? 'دخول' : language === 'en' ? 'Log In' : 'Se connecter'}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <SocialAuthRow
          label={language === 'ar' ? 'أو الدخول عبر' : language === 'en' ? 'Sign in with' : 'Ou continuer avec'}
          onGooglePress={onGooglePress}
          googleLoading={googleLoading}
          disabled={isLoading}
          isDark={isDark}
        />

        <View style={[styles.footerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'ليس لديك حساب؟ '
              : language === 'en'
                ? "Don't have an account? "
                : 'Pas encore de compte ? '}
          </Text>
          <TouchableOpacity onPress={onSwitchToSignup} activeOpacity={0.7}>
            <Text style={[styles.switchLink, { color: accentColor }]}>
              {language === 'ar' ? 'إنشاء حساب' : language === 'en' ? 'Sign Up' : "S'inscrire"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 40,
  },
  card: {
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 10,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 16,
  },
  form: {
    gap: 14,
  },
  inputGroup: {
    width: '100%',
  },
  inputContainer: {
    alignItems: 'center',
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginHorizontal: 6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  optionsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 4,
  },
  rememberRow: {
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberText: {
    fontSize: 12,
    fontWeight: '600',
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '700',
  },
  submitWrapper: {
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 6,
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  gradientBtn: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: WIN_COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  footerRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  footerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  switchLink: {
    fontSize: 13,
    fontWeight: '800',
  },
});

import React, { useRef, useState, type ComponentRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePreferences } from '../../context/AppPreferencesContext';
import { useTranslation } from '../../hooks/useTranslation';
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
  const { t } = useTranslation();
  const isRTL = language === 'ar';
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const accentColor = isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark;
  const inputBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50;
  const inputBorder = isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200;
  const canSubmit = Boolean(email.trim() && password) && !isLoading && !googleLoading;

  return (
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
      <View style={styles.topSection}>
        <View style={styles.headerBlock}>
          <Text style={[styles.title, { color: theme.textMain }]}>
            {t('authLoginTitle')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {t('authLoginSubtitle')}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: inputBg,
                  borderColor: focusedField === 'email' ? accentColor : inputBorder,
                  borderWidth: focusedField === 'email' ? 1.5 : 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={focusedField === 'email' ? accentColor : theme.textMuted}
                style={styles.inputIcon}
              />
              <TextInput
                placeholder={t('authLoginEmailPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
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
                  borderColor: focusedField === 'password' ? accentColor : inputBorder,
                  borderWidth: focusedField === 'password' ? 1.5 : 1,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={focusedField === 'password' ? accentColor : theme.textMuted}
                style={styles.inputIcon}
              />
              <TextInput
                ref={passwordInputRef}
                placeholder={t('authLoginPasswordPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showPassword}
                autoComplete="password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (canSubmit) onSubmit();
                }}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t('authLoginHidePassword') : t('authLoginShowPassword')}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.optionsRow, { justifyContent: isRTL ? 'flex-start' : 'flex-end' }]}>
            <TouchableOpacity onPress={onForgotPassword} activeOpacity={0.7}>
              <Text style={[styles.forgotText, { color: accentColor }]}>
                {t('authLoginForgotPassword')}
              </Text>
            </TouchableOpacity>
          </View>

          {authError && (
            <InlineToast
              message={authError}
              type="error"
              title={t('authLoginErrorTitle')}
              onClose={onClearError}
            />
          )}
          {authSuccess && (
            <InlineToast
              message={authSuccess}
              type="success"
              title={t('authLoginSuccessTitle')}
              onClose={() => { }}
            />
          )}

          <TouchableOpacity
            onPress={onSubmit}
            disabled={isLoading || googleLoading}
            activeOpacity={0.85}
            style={[styles.submitWrapper, !canSubmit && styles.submitDisabled]}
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
                <Text style={styles.submitBtnText}>{t('authLoginSubmit')}</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <SocialAuthRow
          label={t('authLoginSocialLabel')}
          onGooglePress={onGooglePress}
          googleLoading={googleLoading}
          disabled={isLoading}
          isDark={isDark}
        />

        <View style={[styles.footerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {t('authLoginNoAccount')}{' '}
          </Text>
          <TouchableOpacity onPress={onSwitchToSignup} activeOpacity={0.7}>
            <Text style={[styles.switchLink, { color: accentColor }]}>
              {t('authLoginSignupLink')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    marginTop: 85,
    justifyContent: 'flex-start',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 36,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 10,
  },
  topSection: {
    width: '100%',
  },
  bottomSection: {
    width: '100%',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    width: '100%',
  },
  inputContainer: {
    alignItems: 'center',
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginHorizontal: 6,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitWrapper: {
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: WIN_COLORS.blue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  submitDisabled: {
    opacity: 0.65,
  },
  gradientBtn: {
    height: 56,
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

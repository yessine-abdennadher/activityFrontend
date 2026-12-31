import React, { useState } from 'react';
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
import { InlineToast } from '../../components/ui/Toast';
import { forgotPassword, resetPassword, verifyResetOtp } from '../../services/authService';

interface ForgotPasswordViewProps {
  initialEmail?: string;
  onSuccessBackToLogin: (emailUsed: string, message: string) => void;
  onBackToLogin: () => void;
  isDark?: boolean;
}

type ResetStep = 'email' | 'verify' | 'reset';

export const ForgotPasswordView: React.FC<ForgotPasswordViewProps> = ({
  initialEmail = '',
  onSuccessBackToLogin,
  onBackToLogin,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();
  const { t } = useTranslation();
  const isRTL = language === 'ar';

  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const passwordProgress = Math.min(100, Math.round((newPassword.length / 12) * 100));
  const isPasswordSecure = newPassword.length >= 12;

  const accentColor = isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark;
  const inputBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50;
  const inputBorder = isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200;

  const handleSendCode = async () => {
    setError(null);
    setInfoMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(t('authForgotInvalidEmail'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await forgotPassword(cleanEmail);
      if (res.devOtp) {
        setOtp(res.devOtp);
        setInfoMessage(`${res.message} [${t('authPartnerDemoCodeLabel')} : ${res.devOtp}]`);
      } else {
        setInfoMessage(res.message || t('authForgotCodeSent'));
      }
      setStep('verify');
    } catch (err: any) {
      setError(err?.message || t('authForgotRequestError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    setInfoMessage(null);
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError(t('authForgotInvalidCodeLength'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyResetOtp(email.trim(), cleanOtp);
      setInfoMessage(res.message || null);
      setStep('reset');
    } catch (err: any) {
      setError(err?.message || t('authForgotCodeInvalid'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError(null);
    setInfoMessage(null);
    if (!isPasswordSecure) {
      setError(t('authForgotPasswordTooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('authForgotPasswordMismatch'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPassword(email.trim(), otp.trim(), newPassword);
      onSuccessBackToLogin(
        email.trim(),
        res.message || t('authForgotResetSuccess')
      );
    } catch (err: any) {
      setError(err?.message || t('authForgotResetError'));
    } finally {
      setIsLoading(false);
    }
  };

  const stepTitle =
    step === 'email'
      ? t('authForgotTitleEmail')
      : step === 'verify'
        ? t('authForgotTitleVerify')
        : t('authForgotTitleReset');

  const stepSubtitle =
    step === 'email'
      ? t('authForgotSubtitleEmail')
      : step === 'verify'
        ? t('authForgotSubtitleVerify').replace('{{email}}', email)
        : t('authForgotSubtitleReset');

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
      <View style={styles.headerBlock}>
        <View style={[styles.iconBadge, { backgroundColor: isDark ? WIN_COLORS.darkSurface : '#E0F2FE' }]}>
          <Ionicons name="key-outline" size={24} color={accentColor} />
        </View>
        <Text style={[styles.title, { color: theme.textMain }]}>{stepTitle}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{stepSubtitle}</Text>
      </View>

      <View style={styles.form}>
        {step === 'email' && (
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
              placeholder={t('authForgotEmailPlaceholder')}
              placeholderTextColor={theme.textSub}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
            />
          </View>
        )}

        {step === 'verify' && (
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
            <Ionicons name="shield-checkmark-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
            <TextInput
              placeholder="000000"
              placeholderTextColor={theme.textSub}
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              style={[
                styles.input,
                {
                  color: theme.textMain,
                  letterSpacing: 6,
                  fontWeight: '800',
                  textAlign: 'center',
                },
              ]}
            />
          </View>
        )}

        {step === 'reset' && (
          <>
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
                placeholder={t('authForgotEmailPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                <Ionicons
                  name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.strengthRow}>
              <View style={[styles.strengthTrack, { backgroundColor: inputBorder }]}>
                <View
                  style={[
                    styles.strengthFill,
                    {
                      width: `${passwordProgress}%`,
                      backgroundColor: isPasswordSecure ? WIN_COLORS.success : accentColor,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: isPasswordSecure ? WIN_COLORS.success : theme.textMuted }]}>
                {newPassword.length}/12
              </Text>
            </View>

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
                placeholder={t('authForgotConfirmPasswordPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>
          </>
        )}

        {step === 'reset' && (
          <>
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
                placeholder={t('authForgotNewPasswordPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                <Ionicons
                  name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.strengthRow}>
              <View style={[styles.strengthTrack, { backgroundColor: inputBorder }]}>
                <View
                  style={[
                    styles.strengthFill,
                    {
                      width: `${passwordProgress}%`,
                      backgroundColor: isPasswordSecure ? WIN_COLORS.success : accentColor,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: isPasswordSecure ? WIN_COLORS.success : theme.textMuted }]}>
                {newPassword.length}/12
              </Text>
            </View>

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
                placeholder={t('authForgotConfirmPasswordPlaceholder')}
                placeholderTextColor={theme.textSub}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.textMuted}
                />
              </TouchableOpacity>
            </View>
          </>
        )}

        {error && <InlineToast type="error" message={error} onClose={() => setError(null)} />}
        {infoMessage && (
          <InlineToast type="success" message={infoMessage} onClose={() => setInfoMessage(null)} />
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={isLoading}
          onPress={
            step === 'email'
              ? handleSendCode
              : step === 'verify'
                ? handleVerifyOtp
                : handleResetPassword
          }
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
                {step === 'email'
                  ? t('authForgotSendCode')
                  : step === 'verify'
                    ? t('authForgotVerifyCode')
                    : t('authForgotResetPassword')}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {step === 'verify' && (
          <TouchableOpacity onPress={handleSendCode} style={styles.secondaryAction} disabled={isLoading}>
            <Text style={[styles.linkText, { color: accentColor }]}>
              {t('authForgotResendCode')}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={onBackToLogin} style={styles.secondaryAction}>
          <Text style={[styles.linkText, { color: accentColor }]}>
            {t('authForgotBackToLogin')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    marginTop: 100,
    justifyContent: 'flex-start',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 10,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 26,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 8,
    textAlign: 'center',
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
  inputContainer: {
    alignItems: 'center',
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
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
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  strengthTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 999,
  },
  strengthLabel: {
    fontSize: 12,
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
  gradientBtn: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: WIN_COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryAction: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

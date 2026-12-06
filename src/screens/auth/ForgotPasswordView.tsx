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
      setError(
        language === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : language === 'en'
            ? 'Please enter a valid email address.'
            : 'Veuillez saisir une adresse email valide.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await forgotPassword(cleanEmail);
      if (res.devOtp) {
        setOtp(res.devOtp);
        setInfoMessage(`${res.message} [Code démo : ${res.devOtp}]`);
      } else {
        setInfoMessage(
          res.message ||
            (language === 'ar'
              ? 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.'
              : language === 'en'
                ? 'Verification code sent to your email.'
                : 'Code de vérification envoyé à votre adresse email.')
        );
      }
      setStep('verify');
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la demande.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    setInfoMessage(null);
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError(
        language === 'ar'
          ? 'يرجى إدخال الرمز المكون من 6 أرقام.'
          : language === 'en'
            ? 'Please enter the 6-digit code.'
            : 'Veuillez saisir le code à 6 chiffres.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyResetOtp(email.trim(), cleanOtp);
      setInfoMessage(res.message || null);
      setStep('reset');
    } catch (err: any) {
      setError(err?.message || 'Code invalide ou expiré.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError(null);
    setInfoMessage(null);
    if (!isPasswordSecure) {
      setError(
        language === 'ar'
          ? 'يجب أن يتكون كلمة المرور من 12 حرفاً على الأقل.'
          : language === 'en'
            ? 'Password must be at least 12 characters.'
            : 'Le mot de passe doit contenir au moins 12 caractères.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        language === 'ar'
          ? 'كلمات المرور غير متطابقة.'
          : language === 'en'
            ? 'Passwords do not match.'
            : 'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPassword(email.trim(), otp.trim(), newPassword);
      onSuccessBackToLogin(
        email.trim(),
        res.message ||
          (language === 'ar'
            ? 'تم تحديث كلمة المرور بنجاح.'
            : language === 'en'
              ? 'Password updated successfully.'
              : 'Mot de passe réinitialisé avec succès.')
      );
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la réinitialisation.');
    } finally {
      setIsLoading(false);
    }
  };

  const stepTitle =
    step === 'email'
      ? language === 'ar'
        ? 'نسيت كلمة المرور؟'
        : language === 'en'
          ? 'Forgot password?'
          : 'Mot de passe oublié ?'
      : step === 'verify'
        ? language === 'ar'
          ? 'تأكيد رمز التحقق'
          : language === 'en'
            ? 'Verify OTP code'
            : 'Vérification du code'
        : language === 'ar'
          ? 'كلمة مرور جديدة'
          : language === 'en'
            ? 'New password'
            : 'Nouveau mot de passe';

  const stepSubtitle =
    step === 'email'
      ? language === 'ar'
        ? 'أدخل بريدك الإلكتروني لاستلام رمز التحقق المكون من 6 أرقام.'
        : language === 'en'
          ? 'Enter your email to receive a 6-digit verification code.'
          : 'Entrez votre adresse email pour recevoir un code de vérification à 6 chiffres.'
      : step === 'verify'
        ? language === 'ar'
          ? `أدخل الرمز المرسل إلى ${email}`
          : language === 'en'
            ? `Enter the 6-digit code sent to ${email}`
            : `Saisissez le code à 6 chiffres envoyé à ${email}`
        : language === 'ar'
          ? 'اختر كلمة مرور قوية (12 حرفاً على الأقل).'
          : language === 'en'
            ? 'Choose a strong password (at least 12 characters).'
            : 'Choisissez un nouveau mot de passe sécurisé (12 caractères min.).';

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
            shadowColor: WIN_COLORS.cyanDark,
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
                placeholder={language === 'ar' ? 'البريد الإلكتروني' : language === 'en' ? 'Email address' : 'Adresse email'}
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
                  placeholder={language === 'ar' ? 'كلمة المرور الجديدة' : language === 'en' ? 'New password' : 'Nouveau mot de passe'}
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
                  placeholder={language === 'ar' ? 'تأكيد كلمة المرور' : language === 'en' ? 'Confirm password' : 'Confirmer le mot de passe'}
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
                    ? language === 'ar'
                      ? 'إرسال الرمز'
                      : language === 'en'
                        ? 'Send code'
                        : 'Envoyer le code'
                    : step === 'verify'
                      ? language === 'ar'
                        ? 'تحقق'
                        : language === 'en'
                          ? 'Verify code'
                          : 'Vérifier le code'
                      : language === 'ar'
                        ? 'تحديث كلمة المرور'
                        : language === 'en'
                          ? 'Reset password'
                          : 'Réinitialiser'}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {step === 'verify' && (
            <TouchableOpacity onPress={handleSendCode} style={styles.secondaryAction} disabled={isLoading}>
              <Text style={[styles.linkText, { color: accentColor }]}>
                {language === 'ar'
                  ? 'إعادة إرسال الرمز'
                  : language === 'en'
                    ? 'Resend code'
                    : 'Renvoyer le code'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={onBackToLogin} style={styles.secondaryAction}>
            <Text style={[styles.linkText, { color: accentColor }]}>
              {language === 'ar'
                ? 'العودة إلى تسجيل الدخول'
                : language === 'en'
                  ? 'Back to login'
                  : 'Retour à la connexion'}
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
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  card: {
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 8,
  },
  form: {
    gap: 14,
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
    marginTop: 4,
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

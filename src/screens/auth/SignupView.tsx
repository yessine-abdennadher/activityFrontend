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

interface SignupViewProps {
  fullName: string;
  setFullName: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  onGooglePress: () => void;
  googleLoading: boolean;
  onSwitchToLogin: () => void;
  onSwitchToPartnerSignup: () => void;
  authError: string | null;
  authSuccess: string | null;
  onClearError: () => void;
  isDark?: boolean;
}

export const SignupView: React.FC<SignupViewProps> = ({
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  onSubmit,
  isLoading,
  onGooglePress,
  googleLoading,
  onSwitchToLogin,
  onSwitchToPartnerSignup,
  authError,
  authSuccess,
  onClearError,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();
  const isRTL = language === 'ar';
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const accentColor = isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark;
  const inputBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50;
  const inputBorder = isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200;
  const passwordProgress = Math.min(100, Math.round((password.length / 12) * 100));
  const isPasswordSecure = password.length >= 12;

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
              ? 'إنشاء حسابك'
              : language === 'en'
                ? 'Create Your Account'
                : 'Créer votre compte'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'انضم إلى تفرهيدة لاكتشاف ومشاركة أفضل التجارب في تونس.'
              : language === 'en'
                ? 'Join Tfarhida to discover and share the best experiences in Tunisia.'
                : 'Rejoignez Tfarhida pour vivre et partager les meilleures expériences en Tunisie.'}
          </Text>
        </View>

        <View style={styles.form}>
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
            <Ionicons name="person-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
            <TextInput
              placeholder={language === 'ar' ? 'الاسم الكامل' : language === 'en' ? 'Full name' : 'Nom complet'}
              placeholderTextColor={theme.textSub}
              value={fullName}
              onChangeText={setFullName}
              style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
            />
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
              placeholder={language === 'ar' ? 'كلمة المرور (12 حرفاً على الأقل)' : language === 'en' ? 'Password (12+ chars)' : 'Mot de passe (12 car. min.)'}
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

          {password.length > 0 && (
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
                {password.length}/12
              </Text>
            </View>
          )}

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
              placeholder={language === 'ar' ? 'تأكيد كلمة المرور' : language === 'en' ? 'Confirm password' : 'Confirmer le mot de passe'}
              placeholderTextColor={theme.textSub}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
              style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={theme.textMuted}
              />
            </TouchableOpacity>
          </View>

          {authError && (
            <InlineToast
              message={authError}
              type="error"
              title={language === 'ar' ? 'خطأ في التسجيل' : language === 'en' ? 'Signup error' : "Erreur d'inscription"}
              onClose={onClearError}
            />
          )}
          {authSuccess && (
            <InlineToast
              message={authSuccess}
              type="success"
              title={language === 'ar' ? 'تم إنشاء الحساب' : language === 'en' ? 'Account created!' : 'Compte créé !'}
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
                  {language === 'ar' ? 'ابدأ الآن' : language === 'en' ? 'Get Started' : 'Créer mon compte'}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <SocialAuthRow
          label={language === 'ar' ? 'أو التسجيل عبر' : language === 'en' ? 'Sign up with' : "S'inscrire avec"}
          onGooglePress={onGooglePress}
          googleLoading={googleLoading}
          disabled={isLoading}
          isDark={isDark}
        />

        <View style={[styles.footerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'لديك حساب بالفعل؟ '
              : language === 'en'
                ? 'Already have an account? '
                : 'Déjà un compte ? '}
          </Text>
          <TouchableOpacity onPress={onSwitchToLogin} activeOpacity={0.7}>
            <Text style={[styles.switchLink, { color: accentColor }]}>
              {language === 'ar' ? 'تسجيل الدخول' : language === 'en' ? 'Log In' : 'Se connecter'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={onSwitchToPartnerSignup} style={{ alignItems: 'center', marginTop: 12 }} activeOpacity={0.7}>
          <Text style={[styles.switchLink, { color: accentColor }]}>
            {language === 'ar'
              ? 'هل أنت صاحب مكان؟ إنشاء حساب شريك'
              : language === 'en'
                ? 'Own a venue? Become a partner'
                : 'Vous êtes un établissement ? Devenir partenaire'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 30,
  },
  card: {
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 10,
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  roleContainer: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
    gap: 6,
  },
  roleTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  form: {
    gap: 12,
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

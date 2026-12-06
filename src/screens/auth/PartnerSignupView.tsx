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
import { sendPartnerOtp, verifyPartnerOtp } from '../../services/authService';
import type { AuthUser } from '../../types';

interface PartnerSignupViewProps {
  onSuccess: (user: AuthUser) => void;
  onBackToClientSignup: () => void;
  isDark?: boolean;
}

type PartnerStep = 'details' | 'verify';
type PartnerPlan = 'standard' | 'pro' | 'premium';

export const PartnerSignupView: React.FC<PartnerSignupViewProps> = ({
  onSuccess,
  onBackToClientSignup,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();
  const isRTL = language === 'ar';

  const [step, setStep] = useState<PartnerStep>('details');
  const [plan, setPlan] = useState<PartnerPlan>('pro');
  const [managerName, setManagerName] = useState('');
  const [establishmentName, setEstablishmentName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('Sfax');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const accentColor = isDark ? WIN_COLORS.cyanLight : WIN_COLORS.cyanDark;
  const inputBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate50;
  const inputBorder = isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200;
  const passwordProgress = Math.min(100, Math.round((password.length / 12) * 100));
  const isPasswordSecure = password.length >= 12;

  const handleSendOtp = async () => {
    setError(null);
    setInfoMessage(null);
    if (!managerName.trim() || !establishmentName.trim() || !whatsapp.trim() || !email.trim().includes('@')) {
      setError(
        language === 'ar'
          ? 'يرجى ملء جميع الحقول المطلوبة.'
          : language === 'en'
            ? 'Please fill in all required fields.'
            : 'Veuillez remplir tous les champs obligatoires.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendPartnerOtp({
        managerName: managerName.trim(),
        establishmentName: establishmentName.trim(),
        whatsapp: whatsapp.trim(),
        city: city.trim() || 'Sfax',
        email: email.trim(),
        plan,
      });
      if (res.devOtp) {
        setOtp(res.devOtp);
        setInfoMessage(`${res.message} [Code démo : ${res.devOtp}]`);
      } else {
        setInfoMessage(
          res.message ||
            (language === 'ar'
              ? 'تم إرسال رمز التحقق إلى بريدك الإلكتروني.'
              : 'Code OTP envoyé par email.')
        );
      }
      setStep('verify');
    } catch (err: any) {
      setError(err?.message || "Impossible d'envoyer le code OTP.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndCreate = async () => {
    setError(null);
    if (otp.trim().length !== 6) {
      setError(
        language === 'ar'
          ? 'يرجى إدخال رمز التحقق المكون من 6 أرقام.'
          : 'Veuillez saisir le code OTP à 6 chiffres.'
      );
      return;
    }
    if (!isPasswordSecure) {
      setError(
        language === 'ar'
          ? 'يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل.'
          : 'Le mot de passe doit contenir au moins 12 caractères.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        language === 'ar'
          ? 'كلمات المرور غير متطابقة.'
          : 'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const partnerUser = await verifyPartnerOtp({
        email: email.trim(),
        otp: otp.trim(),
        password,
      });
      onSuccess(partnerUser);
    } catch (err: any) {
      setError(err?.message || 'Code OTP invalide ou expiré.');
    } finally {
      setIsLoading(false);
    }
  };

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
          <View style={[styles.badgeIcon, { backgroundColor: isDark ? WIN_COLORS.darkSurface : '#E0F2FE' }]}>
            <Ionicons name="business-outline" size={22} color={accentColor} />
          </View>
          <Text style={[styles.title, { color: theme.textMain }]}>
            {language === 'ar'
              ? 'حساب شريك تفرهيدة'
              : language === 'en'
                ? 'Partner Onboarding'
                : 'Espace Établissement'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {step === 'details'
              ? language === 'ar'
                ? 'أنشئ حساب مكانك مع التحقق بالبريد الإلكتروني.'
                : 'Créez votre compte gérant avec vérification OTP sécurisée.'
              : language === 'ar'
                ? `أدخل الرمز المرسل إلى ${email} واختر كلمة المرور.`
                : `Saisissez le code envoyé à ${email} et votre mot de passe.`}
          </Text>
        </View>

        {step === 'details' ? (
          <View style={styles.form}>
            <View style={[styles.planRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {(['standard', 'pro', 'premium'] as const).map((tier) => {
                const active = plan === tier;
                return (
                  <TouchableOpacity
                    key={tier}
                    onPress={() => setPlan(tier)}
                    style={[
                      styles.planChip,
                      {
                        backgroundColor: active ? accentColor : inputBg,
                        borderColor: active ? accentColor : inputBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.planChipText,
                        { color: active ? WIN_COLORS.white : theme.textMuted },
                      ]}
                    >
                      {tier.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="person-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'اسم المسؤول' : language === 'en' ? 'Manager full name' : 'Nom du gérant'}
                placeholderTextColor={theme.textSub}
                value={managerName}
                onChangeText={setManagerName}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="storefront-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'اسم المكان' : language === 'en' ? 'Establishment name' : "Nom de l'établissement"}
                placeholderTextColor={theme.textSub}
                value={establishmentName}
                onChangeText={setEstablishmentName}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="logo-whatsapp" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder="WhatsApp (+216 ...)"
                placeholderTextColor={theme.textSub}
                value={whatsapp}
                onChangeText={setWhatsapp}
                keyboardType="phone-pad"
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="location-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'المدينة' : language === 'en' ? 'City' : 'Ville (ex: Sfax)'}
                placeholderTextColor={theme.textSub}
                value={city}
                onChangeText={setCity}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="mail-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'البريد المهني' : language === 'en' ? 'Business email' : 'Email professionnel'}
                placeholderTextColor={theme.textSub}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>
          </View>
        ) : (
          <View style={styles.form}>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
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
                style={[styles.input, { color: theme.textMain, letterSpacing: 6, fontWeight: '800', textAlign: 'center' }]}
              />
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'كلمة المرور (12 حرفاً)' : 'Mot de passe (12 car. min.)'}
                placeholderTextColor={theme.textSub}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.strengthRow}>
              <View style={[styles.strengthTrack, { backgroundColor: inputBorder }]}>
                <View
                  style={[
                    styles.strengthFill,
                    { width: `${passwordProgress}%`, backgroundColor: isPasswordSecure ? WIN_COLORS.success : accentColor },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: isPasswordSecure ? WIN_COLORS.success : theme.textMuted }]}>
                {password.length}/12
              </Text>
            </View>

            <View
              style={[
                styles.inputContainer,
                { backgroundColor: inputBg, borderColor: inputBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={18} color={theme.textMuted} style={styles.inputIcon} />
              <TextInput
                placeholder={language === 'ar' ? 'تأكيد كلمة المرور' : 'Confirmer le mot de passe'}
                placeholderTextColor={theme.textSub}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                style={[styles.input, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}
              />
            </View>
          </View>
        )}

        {error && <InlineToast type="error" message={error} onClose={() => setError(null)} />}
        {infoMessage && <InlineToast type="success" message={infoMessage} onClose={() => setInfoMessage(null)} />}

        <TouchableOpacity
          onPress={step === 'details' ? handleSendOtp : handleVerifyAndCreate}
          disabled={isLoading}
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
                {step === 'details'
                  ? language === 'ar'
                    ? 'إرسال رمز التحقق'
                    : language === 'en'
                      ? 'Send OTP code'
                      : 'Recevoir le code OTP'
                  : language === 'ar'
                    ? 'تأكيد وإنشاء الحساب'
                    : language === 'en'
                      ? 'Verify & Create'
                      : 'Valider et créer'}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBackToClientSignup} style={styles.footerLinkBtn}>
          <Text style={[styles.footerLinkText, { color: accentColor }]}>
            {language === 'ar'
              ? 'العودة إلى حساب الزائر'
              : language === 'en'
                ? 'Back to explorer signup'
                : 'Retour à l’inscription client'}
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
    paddingTop: 20,
  },
  card: {
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 38,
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
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  form: {
    gap: 11,
  },
  planRow: {
    gap: 8,
    marginBottom: 4,
  },
  planChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  planChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  inputContainer: {
    alignItems: 'center',
    height: 50,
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
    marginTop: 14,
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
  footerLinkBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  footerLinkText: {
    fontSize: 13,
    fontWeight: '700',
  },
});

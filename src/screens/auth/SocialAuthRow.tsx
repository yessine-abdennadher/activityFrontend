import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import { WIN_COLORS } from '../../theme';

interface SocialAuthRowProps {
  label: string;
  onGooglePress: () => void;
  googleLoading?: boolean;
  disabled?: boolean;
  isDark?: boolean;
}

export const SocialAuthRow: React.FC<SocialAuthRowProps> = ({
  label,
  onGooglePress,
  googleLoading = false,
  disabled = false,
  isDark = false,
}) => {
  const { language, theme } = usePreferences();

  const googleLabel =
    language === 'ar'
      ? 'المتابعة عبر جوجل'
      : language === 'en'
        ? 'Continue with Google'
        : 'Continuer avec Google';

  return (
    <View style={styles.container}>
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: theme.cardBorder }]} />
        <Text style={[styles.dividerText, { color: theme.textMuted }]}>{label}</Text>
        <View style={[styles.dividerLine, { backgroundColor: theme.cardBorder }]} />
      </View>

      <TouchableOpacity
        style={[
          styles.googleBtn,
          {
            backgroundColor: isDark ? WIN_COLORS.darkSurface : WIN_COLORS.white,
            borderColor: isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200,
          },
        ]}
        onPress={onGooglePress}
        disabled={disabled || googleLoading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={googleLabel}
      >
        {googleLoading ? (
          <ActivityIndicator size="small" color="#EA4335" />
        ) : (
          <Ionicons name="logo-google" size={19} color="#EA4335" />
        )}
        <Text style={[styles.googleText, { color: theme.textMain }]}>{googleLabel}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 18,
    alignItems: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  googleBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

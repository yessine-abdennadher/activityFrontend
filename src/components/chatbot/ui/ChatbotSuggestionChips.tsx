/**
 * ChatbotSuggestionChips.tsx
 * Ruban horizontal de suggestions rapides et contextuelles pour guider l'utilisateur.
 */

import React from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { getAppFont } from '../../../theme/typography';

interface ChatbotSuggestionChipsProps {
  suggestions: string[];
  onSelectSuggestion: (suggestion: string) => void;
  disabled?: boolean;
}

function getChipIcon(cleanLower: string): { name: keyof typeof Ionicons.glyphMap; isLocation: boolean } {
  if (
    cleanLower.includes('position') ||
    cleanLower.includes('gps') ||
    cleanLower.includes('autour') ||
    cleanLower.includes('ba7dheya') ||
    cleanLower.includes('near me') ||
    cleanLower.includes('location') ||
    cleanLower.includes('قريب') ||
    cleanLower.includes('الموقع')
  ) {
    return { name: 'location-sharp', isLocation: true };
  }
  if (cleanLower.includes('café') || cleanLower.includes('cafe') || cleanLower.includes('9ahwa') || cleanLower.includes('coffee') || cleanLower.includes('قهوة')) {
    return { name: 'cafe-outline', isLocation: false };
  }
  if (cleanLower.includes('resto') || cleanLower.includes('restaurant') || cleanLower.includes('مطعم')) {
    return { name: 'restaurant-outline', isLocation: false };
  }
  if (cleanLower.includes('promo') || cleanLower.includes('offre') || cleanLower.includes('deal') || cleanLower.includes('عروض') || cleanLower.includes('cher') || cleanLower.includes('ar5as') || cleanLower.includes('أرخص')) {
    return { name: 'pricetag-outline', isLocation: false };
  }
  if (cleanLower.includes('toutes') || cleanLower.includes('all outings') || cleanLower.includes('kol el') || cleanLower.includes('كل')) {
    return { name: 'refresh-outline', isLocation: false };
  }
  return { name: 'sparkles-outline', isLocation: false };
}

export const ChatbotSuggestionChips: React.FC<ChatbotSuggestionChipsProps> = ({
  suggestions,
  onSelectSuggestion,
  disabled = false,
}) => {
  const { theme, isDark, language } = usePreferences();
  const isRTL = language === 'ar';

  if (!Array.isArray(suggestions) || suggestions.length === 0) {
    return null;
  }

  return (
    <View style={[styles.wrapper, { opacity: disabled ? 0.5 : 1 }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        contentContainerStyle={[
          styles.content,
          { flexDirection: isRTL ? 'row-reverse' : 'row' },
        ]}
      >
        {suggestions.map((sug, idx) => {
          const cleanText = sug.replace(/📍/g, '').trim();
          const { name: iconName, isLocation } = getChipIcon(cleanText.toLowerCase());

          return (
            <TouchableOpacity
              key={`chip-${idx}-${cleanText.slice(0, 10)}`}
              disabled={disabled}
              style={[
                styles.chip,
                {
                  backgroundColor: isLocation
                    ? `${theme.primary}18`
                    : isDark
                    ? 'rgba(30, 41, 59, 0.85)'
                    : '#FFFFFF',
                  borderColor: isLocation ? theme.primary : theme.cardBorder,
                },
              ]}
              onPress={() => onSelectSuggestion(cleanText)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={cleanText}
            >
              <View style={[styles.chipInner, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Ionicons
                  name={iconName}
                  size={14}
                  color={isLocation ? theme.primary : theme.textMuted}
                />
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isLocation ? theme.primary : theme.textMain,
                      fontFamily: getAppFont(isLocation ? 'semibold' : 'medium', false, isRTL),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {cleanText}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: 6,
  },
  content: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  chipInner: {
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

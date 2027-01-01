/**
 * ChatbotMessageBubble.tsx
 * Composant de bulle de message adaptatif pour l'utilisateur et l'assistant.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Share, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { useTranslation } from '../../../hooks/useTranslation';
import { getAppFont } from '../../../theme/typography';
import { ChatbotCardsCarousel } from '../cards/ChatbotCardsCarousel';
import { ChatbotOutingPlanCard } from '../cards/ChatbotOutingPlanCard';
import type { ChatbotMessage, ChatActionButton, ChatCardItem } from '../types/chatbot.types';

const ACTION_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  OPEN_INTERACTIVE_MAP: 'map-outline',
  OPEN_FILTERS_MODAL: 'options-outline',
  OPEN_PARTNER_DASHBOARD: 'storefront-outline',
  OPEN_ACTIVITY_DETAIL: 'location-outline',
  OPEN_TAB: 'compass-outline',
  CALL_PHONE: 'call-outline',
  OPEN_WHATSAPP: 'logo-whatsapp',
  OPEN_MAPS: 'navigate-outline',
  OPEN_URL: 'open-outline',
  OPEN_AUTH: 'log-in-outline',
  OPEN_RECOMMENDATION_FLOW: 'sparkles-outline',
};

interface ChatbotMessageBubbleProps {
  message: ChatbotMessage;
  onSelectActivityId?: (id: string) => void;
  onNavigateToHome?: () => void;
  onRetry?: (text: string, retryIdemKey?: string) => void;
  onSendPrompt?: (text: string) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (id: string) => void;
  onExecuteAction?: (action: ChatActionButton) => void;
  onFeedback?: (messageId: string, rating: 'up' | 'down') => void;
  onOpenWhatsApp?: (card: ChatCardItem) => void;
  onOpenDirections?: (card: ChatCardItem) => void;
}

export const ChatbotMessageBubble: React.FC<ChatbotMessageBubbleProps> = ({
  message,
  onSelectActivityId,
  onNavigateToHome,
  onRetry,
  onSendPrompt,
  favoriteIds = [],
  onToggleFavorite,
  onExecuteAction,
  onFeedback,
  onOpenWhatsApp,
  onOpenDirections,
}) => {
  const { theme, isDark, language } = usePreferences();
  const { t } = useTranslation();
  const isRTL = language === 'ar';
  const isUser = message.sender === 'user';

  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const hasCards = Boolean(message.cards && message.cards.length > 0);
  const hasPlan = Boolean(message.planSteps && message.planSteps.length > 0);

  const displayText = React.useMemo(() => {
    if ((hasCards || hasPlan) && message.introText) return message.introText;
    if ((!hasCards && !hasPlan) || !message.text) return message.text;
    const cleanLines = message.text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => !/^(\d+|[\u0660-\u0669]+)[\.\-]\s+/.test(l));
    const result = cleanLines.join('\n').trim();
    return result || message.text;
  }, [message.text, message.introText, hasCards, hasPlan]);

  const isMessageRTL = isRTL || /[\u0600-\u06FF]/.test(displayText || '');

  const handleFeedback = (rating: 'up' | 'down') => {
    setFeedback(rating);
    onFeedback?.(message.id, rating);
  };

  const handleShareCopy = () => {
    if (message.text) {
      void Share.share({ message: message.text });
    }
  };

  return (
    <Animated.View
      style={[
        styles.outerContainer,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View
        style={[
          styles.row,
          {
            justifyContent: isUser
              ? isRTL ? 'flex-start' : 'flex-end'
              : isRTL ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        {/* Avatar léger 2 couches (évite 200+ LinearGradient sur Android) */}
        {!isUser && (
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: `${theme.primary}20`,
                marginRight: isRTL ? 0 : 8,
                marginLeft: isRTL ? 8 : 0,
              },
            ]}
          >
            <Ionicons name="sparkles" size={13} color={theme.primary} />
          </View>
        )}

        <View style={styles.bubbleWrapper}>
          <TouchableOpacity
            activeOpacity={0.92}
            onLongPress={handleShareCopy}
            delayLongPress={400}
            style={[
              styles.bubble,
              isUser
                ? [
                    styles.userBubble,
                    isRTL ? { borderBottomRightRadius: 20, borderBottomLeftRadius: 4 } : null,
                    { backgroundColor: theme.primary },
                  ]
                : [
                    styles.botBubble,
                    isRTL ? { borderTopLeftRadius: 20, borderTopRightRadius: 4 } : null,
                    {
                      backgroundColor: message.isError
                        ? isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2'
                        : theme.cardBg,
                      borderColor: message.isError
                        ? isDark ? 'rgba(239, 68, 68, 0.35)' : '#FCA5A5'
                        : theme.cardBorder,
                    },
                  ],
            ]}
          >
            <Text
              style={[
                styles.text,
                {
                  color: isUser
                    ? '#FFFFFF'
                    : message.isError
                    ? isDark ? '#FCA5A5' : '#DC2626'
                    : theme.textMain,
                  textAlign: isMessageRTL ? 'right' : 'left',
                  writingDirection: isMessageRTL ? 'rtl' : 'ltr',
                  fontFamily: getAppFont('regular', false, isMessageRTL),
                },
              ]}
            >
              {displayText}
            </Text>

            {/* Boutons d'action backend (Deep Links / HELP_GENERAL) */}
            {Array.isArray(message.actionButtons) && message.actionButtons.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {message.actionButtons.slice(0, 3).map((btn, i) => {
                  const iconName = ACTION_ICON_MAP[btn.actionType] || 'compass-outline';
                  return (
                    <TouchableOpacity
                      key={`act-btn-${i}`}
                      style={[styles.actionCta, { backgroundColor: theme.primary }]}
                      onPress={() => {
                        if (onExecuteAction && ACTION_ICON_MAP[btn.actionType]) {
                          onExecuteAction(btn);
                        } else if (btn.actionType === 'NAVIGATE_HOME' || !onSendPrompt) {
                          onNavigateToHome?.();
                        } else {
                          onSendPrompt(btn.label);
                        }
                      }}
                      activeOpacity={0.85}
                    >
                      <Ionicons name={iconName} size={14} color="#FFFFFF" />
                      <Text style={styles.actionCtaText}>{btn.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {message.showExploreAction && onNavigateToHome && (
              <TouchableOpacity
                style={[styles.actionCta, { backgroundColor: theme.primary }]}
                onPress={onNavigateToHome}
                activeOpacity={0.85}
              >
                <Ionicons name="compass-outline" size={15} color="#FFFFFF" />
                <Text style={styles.actionCtaText}>{t('chatbotExploreTrendingBtn')}</Text>
              </TouchableOpacity>
            )}

            {message.isError && message.retryText && onRetry && (
              <TouchableOpacity
                style={[styles.actionCta, { backgroundColor: '#EF4444', marginTop: 8 }]}
                onPress={() => onRetry(message.retryText!, message.retryIdemKey)}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh-outline" size={14} color="#FFFFFF" />
                <Text style={styles.actionCtaText}>
                  {language === 'ar' ? 'إعادة المحاولة' : language === 'en' ? 'Retry' : 'Réessayer'}
                </Text>
              </TouchableOpacity>
            )}

            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 12 }}>
              <Text
                style={[
                  styles.time,
                  {
                    color: isUser ? 'rgba(255,255,255,0.7)' : theme.textMuted,
                    fontFamily: getAppFont('regular', false, isRTL),
                  },
                ]}
              >
                {message.time}
              </Text>

              {!isUser && !message.isError && message.id !== 'welcome-init' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <TouchableOpacity onPress={() => handleFeedback('up')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <Ionicons
                      name={feedback === 'up' ? 'thumbs-up' : 'thumbs-up-outline'}
                      size={13}
                      color={feedback === 'up' ? theme.primary : theme.textMuted}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleFeedback('down')} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <Ionicons
                      name={feedback === 'down' ? 'thumbs-down' : 'thumbs-down-outline'}
                      size={13}
                      color={feedback === 'down' ? '#EF4444' : theme.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {hasCards && (
        <View style={styles.carouselWrapper}>
          <ChatbotCardsCarousel
            cards={message.cards!}
            onSelectActivityId={onSelectActivityId}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
            onOpenWhatsApp={onOpenWhatsApp}
            onOpenDirections={onOpenDirections}
          />
        </View>
      )}

      {hasPlan && (
        <View style={styles.planWrapper}>
          <ChatbotOutingPlanCard
            steps={message.planSteps!}
            onSelectActivityId={onSelectActivityId}
            onReplaceStep={onSendPrompt}
          />
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  bubbleWrapper: {
    maxWidth: '85%',
  },
  carouselWrapper: {
    width: '100%',
    marginTop: 6,
  },
  planWrapper: {
    width: '100%',
    marginTop: 6,
  },
  bubble: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 20,
  },
  botBubble: {
    borderTopLeftRadius: 4,
    borderWidth: 1,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  text: {
    fontSize: 14,
    lineHeight: 21,
  },
  actionCta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  actionCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  time: {
    fontSize: 10,
  },
});

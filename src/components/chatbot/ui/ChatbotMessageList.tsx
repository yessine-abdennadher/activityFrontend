/**
 * ChatbotMessageList.tsx
 * Liste virtualisée (FlatList) des messages avec Empty State immersif et bouton retour en bas.
 */

import React, { useState } from 'react';
import { StyleSheet, FlatList, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { getAppFont } from '../../../theme/typography';
import { ChatbotMessageBubble } from './ChatbotMessageBubble';
import { ChatbotTypingIndicator } from './ChatbotTypingIndicator';
import { KharjaBotOrb } from './KharjaBotOrb';
import type { ChatbotMessage, ChatActionButton, ChatCardItem } from '../types/chatbot.types';

interface ChatbotMessageListProps {
  messages: ChatbotMessage[];
  isTyping: boolean;
  scrollViewRef: React.RefObject<any>;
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

const STARTER_CARDS = {
  fr: [
    { icon: 'cafe-outline' as const, title: 'Café calme', prompt: 'Café calme avec wifi' },
    { icon: 'restaurant-outline' as const, title: 'Resto budget', prompt: 'Restaurant pas cher' },
    { icon: 'sparkles-outline' as const, title: 'Soirée & fun', prompt: 'Sortie fun ce soir' },
    { icon: 'location-outline' as const, title: 'Autour de moi', prompt: 'Sorties autour de moi' },
  ],
  en: [
    { icon: 'cafe-outline' as const, title: 'Quiet café', prompt: 'Quiet coffee shop with wifi' },
    { icon: 'restaurant-outline' as const, title: 'Budget food', prompt: 'Cheap good restaurant' },
    { icon: 'sparkles-outline' as const, title: 'Evening fun', prompt: 'Fun outing tonight' },
    { icon: 'location-outline' as const, title: 'Near me', prompt: 'Places near me' },
  ],
  ar: [
    { icon: 'cafe-outline' as const, title: 'قهوة هادية', prompt: 'قهوة هادية فيها ويفي' },
    { icon: 'restaurant-outline' as const, title: 'مطعم مناسب', prompt: 'مطعم بسعر مناسب' },
    { icon: 'sparkles-outline' as const, title: 'جو وترفيه', prompt: 'خرجة ترفيهية الليلة' },
    { icon: 'location-outline' as const, title: 'قريب مني', prompt: 'أماكن قريبة مني' },
  ],
};

export const ChatbotMessageList: React.FC<ChatbotMessageListProps> = ({
  messages,
  isTyping,
  scrollViewRef,
  onSelectActivityId,
  onNavigateToHome,
  onRetry,
  onSendPrompt,
  favoriteIds,
  onToggleFavorite,
  onExecuteAction,
  onFeedback,
  onOpenWhatsApp,
  onOpenDirections,
}) => {
  const { theme, language } = usePreferences();
  const isRTL = language === 'ar';
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const langKey = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  const starters = STARTER_CARDS[langKey];
  const isFreshWelcome = messages.length <= 1 && !isTyping;

  const handleScroll = (e: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const distanceFromBottom = contentSize.height - (layoutMeasurement.height + contentOffset.y);
    setShowScrollBottom(distanceFromBottom > 160);
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={scrollViewRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatbotMessageBubble
            message={item}
            onSelectActivityId={onSelectActivityId}
            onNavigateToHome={onNavigateToHome}
            onRetry={onRetry}
            onSendPrompt={onSendPrompt}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
            onExecuteAction={onExecuteAction}
            onFeedback={onFeedback}
            onOpenWhatsApp={onOpenWhatsApp}
            onOpenDirections={onOpenDirections}
          />
        )}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={100}
        ListHeaderComponent={
          isFreshWelcome && onSendPrompt ? (
            <View style={styles.emptyHero}>
              <KharjaBotOrb size={68} animated={true} state="idle" />
              <Text
                style={[
                  styles.heroTitle,
                  { color: theme.textMain, fontFamily: getAppFont('bold', true, isRTL) },
                ]}
              >
                {language === 'ar'
                  ? 'وين تحب تخرج اليوم؟'
                  : language === 'en'
                  ? 'Where are we going today?'
                  : 'On sort où aujourd’hui ?'}
              </Text>
              <View style={[styles.starterGrid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                {starters.map((card, i) => (
                  <TouchableOpacity
                    key={`starter-${i}`}
                    style={[
                      styles.starterCard,
                      { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
                    ]}
                    onPress={() => onSendPrompt(card.prompt)}
                    activeOpacity={0.78}
                  >
                    <Ionicons name={card.icon} size={18} color={theme.primary} />
                    <Text
                      style={[
                        styles.starterTitle,
                        { color: theme.textMain, fontFamily: getAppFont('semibold', false, isRTL) },
                      ]}
                      numberOfLines={1}
                    >
                      {card.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : undefined
        }
        ListFooterComponent={isTyping ? <ChatbotTypingIndicator /> : undefined}
      />

      {showScrollBottom && (
        <TouchableOpacity
          style={[styles.scrollBottomBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
          onPress={() => scrollViewRef.current?.scrollToEnd?.({ animated: true })}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-down" size={16} color={theme.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  emptyHero: {
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  heroTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  starterGrid: {
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  starterCard: {
    width: '47%',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  starterTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollBottomBtn: {
    position: 'absolute',
    right: 16,
    bottom: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
});

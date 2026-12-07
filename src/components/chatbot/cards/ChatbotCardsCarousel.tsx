/**
 * ChatbotCardsCarousel.tsx
 * Carrousel horizontal fluide pour les cartes de sorties recommandées par l'IA.
 */

import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { ChatbotRecommendationCard } from './ChatbotRecommendationCard';
import type { ChatCardItem } from '../types/chatbot.types';

interface ChatbotCardsCarouselProps {
  cards: ChatCardItem[];
  onSelectActivityId?: (id: string) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (id: string) => void;
  onOpenWhatsApp?: (card: ChatCardItem) => void;
  onOpenDirections?: (card: ChatCardItem) => void;
}

export const ChatbotCardsCarousel: React.FC<ChatbotCardsCarouselProps> = ({
  cards,
  onSelectActivityId,
  favoriteIds = [],
  onToggleFavorite,
  onOpenWhatsApp,
  onOpenDirections,
}) => {
  if (!Array.isArray(cards) || cards.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        nestedScrollEnabled={true}
        snapToInterval={242}
        decelerationRate="fast"
        contentContainerStyle={styles.content}
      >
        {cards.map((card) => (
          <ChatbotRecommendationCard
            key={`card-item-${card.id}`}
            card={card}
            onPress={onSelectActivityId}
            isFavorite={favoriteIds.includes(card.id)}
            onToggleFavorite={onToggleFavorite}
            onOpenWhatsApp={onOpenWhatsApp}
            onOpenDirections={onOpenDirections}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 4,
    marginHorizontal: -16,
  },
  content: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    paddingVertical: 4,
  },
});


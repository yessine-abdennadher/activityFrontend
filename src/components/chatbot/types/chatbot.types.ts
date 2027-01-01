/**
 * chatbot.types.ts
 * Types et interfaces stricts pour le module KharjaBot IA.
 */

import type { ChatHistoryItem } from '../../../services/chatbotService';

export type { ChatHistoryItem };

export interface ChatCardItem {
  id: string;
  name: string;
  category?: string;
  city?: string;
  rating?: number | null;
  imageUrl?: string;
  priceLevel?: string | number;
  address?: string;
  amenities?: string[];
  powerBackupMode?: boolean;
  powerConfirmed?: boolean;
  powerLastReportStatus?: 'light_on' | 'light_off' | null;
  powerLastReportAt?: string | null;
  powerYesVotes?: number;
  isOpenNow?: boolean | null;
  reviewsCount?: number;
  priceMin?: number | null;
  priceMax?: number | null;
  distanceKm?: number | null;
  phone?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  hasMenu?: boolean;
  menuPdfUrl?: string | null;
  topMenuItems?: Array<{
    name: string;
    nameAr?: string;
    price?: number;
  }>;
  coordinates?: { latitude: number; longitude: number } | null;
  loyaltyProgram?: {
    isActive: boolean;
    requiredStamps?: number;
    rewardLabel?: string;
  } | null;
  matchScore?: number;
  promotion?: {
    isPromo: boolean;
    promoLabel?: string;
    discountPercent?: number;
    targetItem?: string;
    promoPrice?: number | null;
    originalPrice?: number | null;
    validUntil?: string | null;
  } | null;
  events?: Array<{
    title: string;
    date?: string;
    time?: string;
    category?: string;
    price?: number | null;
    description?: string;
  }>;
}

export interface ChatActionButton {
  label: string;
  actionType: string;
  params?: Record<string, unknown>;
}

export interface OutingPlanStep {
  stepIndex?: number;
  category: string;
  activity?: ChatCardItem | null;
  activityId?: string | null;
  status?: 'done' | 'empty' | 'pending';
  relaxed?: string[];
}

export interface ChatbotMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  introText?: string;
  time: string;
  suggestions?: string[];
  cards?: ChatCardItem[];
  planSteps?: OutingPlanStep[];
  actionButtons?: ChatActionButton[];
  isError?: boolean;
  retryText?: string;
  retryIdemKey?: string;
  showExploreAction?: boolean;
}

export interface ChatbotScreenProps {
  onNavigateToHome?: () => void;
  onSelectActivityId?: (activityId: string) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (activityId: string) => void;
  onExecuteAction?: (action: ChatActionButton) => void;
}

export interface UseChatbotReturn {
  messages: ChatbotMessage[];
  isTyping: boolean;
  inputVal: string;
  setInputVal: (val: string) => void;
  activeSuggestions: string[];
  sendMessage: (textToSend?: string, retryIdemKey?: string) => Promise<void>;
  cancelGeneration: () => void;
  resetChat: () => Promise<void>;
  historyVisible: boolean;
  conversations: ChatHistoryItem[];
  activeConversationId: string | null;
  openHistory: () => void;
  closeHistory: () => void;
  startNewChat: () => Promise<void>;
  resumeDiscussion: (item: ChatHistoryItem) => Promise<void>;
  deleteDiscussion: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  submitFeedback: (messageId: string, rating: 'up' | 'down') => Promise<boolean>;
}

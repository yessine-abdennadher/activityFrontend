/**
 * useChatbot.ts
 * Hook personnalisé reliant directement le frontend à l'API KharjaBot :
 * - Initialise la session auprès du backend (message d'accueil + suggestions réelles)
 * - Transmet les prompts en streaming SSE (/chat/send/stream) avec annulation et idempotence sur retry
 * - Utilise un mapper unique restaurant toutes les métadonnées (cards, planSteps, actionButtons)
 * - Garde les effets de bord (persistance historique) strictement hors des setters React
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from '../../../hooks/useTranslation';
import { useLocation } from '../../../context/LocationContext';
import { chatbotService } from '../../../services/chatbotService';
import type { ChatbotMessage, UseChatbotReturn, ChatHistoryItem } from '../types/chatbot.types';

function formatTime(value?: string | number | Date): string {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function mapRawMessage(m: any, idx: number, prefix: string): ChatbotMessage {
  return {
    id: String(m._id || m.id || `${prefix}-${idx}`),
    sender: m.sender === 'user' ? 'user' : 'bot',
    text: String(m.text || ''),
    introText: m.introText || m.metadata?.introText,
    time: typeof m.time === 'string' && m.time ? m.time : formatTime(m.timestamp),
    suggestions: Array.isArray(m.suggestions) ? m.suggestions : undefined,
    cards: m.cards || m.metadata?.cards,
    planSteps: m.planSteps || m.metadata?.planSteps,
    actionButtons: m.actionButtons || m.metadata?.actionButtons,
  };
}

function makeIdempotencyKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useChatbot(): UseChatbotReturn {
  const { t, language } = useTranslation();
  const { location, permissionStatus, requestGpsLocation } = useLocation();

  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [activeSuggestions, setActiveSuggestions] = useState<string[]>([]);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [conversations, setConversations] = useState<ChatHistoryItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const currentSessionRef = useRef<{ sessionId: string; sessionToken: string } | null>(null);
  const messagesRef = useRef<ChatbotMessage[]>([]);
  const localIdSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const initialLoadDone = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const nextLocalId = useCallback((prefix: string) => {
    localIdSeqRef.current += 1;
    return `${prefix}-${localIdSeqRef.current}`;
  }, []);

  const hasGps = permissionStatus === 'granted' || location.source === 'gps';
  const locationRef = useRef({ hasGps, coords: location.coords, city: location.city });
  useEffect(() => {
    locationRef.current = { hasGps, coords: location.coords, city: location.city };
  }, [hasGps, location.coords, location.city]);

  const defaultSuggestions = useCallback(
    () =>
      locationRef.current.city
        ? [locationRef.current.city, 'Cafés', 'Restaurants', 'Promos']
        : ['Autour de moi', 'Cafés', 'Restaurants', 'Promos'],
    []
  );

  // Initialisation dynamique de la session et des suggestions depuis le backend
  useEffect(() => {
    let isSubscribed = true;

    async function loadBackendSession() {
      setIsTyping(true);
      try {
        const sessionData = await chatbotService.getOrCreateSession(language, false, {
          hasGps,
          userCity: location.city || undefined,
        });
        if (!isSubscribed) return;

        currentSessionRef.current = {
          sessionId: sessionData.sessionId,
          sessionToken: sessionData.sessionToken,
        };
        setActiveConversationId(sessionData.sessionId);

        try {
          const storedHistory = await chatbotService.getConversationHistory();
          if (isSubscribed) setConversations(storedHistory);
        } catch {}

        if (Array.isArray(sessionData.messages) && sessionData.messages.length > 0) {
          const mapped = sessionData.messages.map((m, idx) =>
            mapRawMessage(m, idx, `session-${sessionData.sessionId}`)
          );
          setMessages(mapped);

          if (Array.isArray(sessionData.suggestions) && sessionData.suggestions.length > 0) {
            setActiveSuggestions(sessionData.suggestions);
          } else {
            const lastBot = [...mapped].reverse().find((m) => m.sender === 'bot');
            setActiveSuggestions(lastBot?.suggestions || []);
          }
        } else {
          setMessages([
            {
              id: 'welcome-init',
              sender: 'bot',
              text: t('chatbotWelcome'),
              time: formatTime(),
            },
          ]);
          setActiveSuggestions(
            sessionData.suggestions && sessionData.suggestions.length > 0
              ? sessionData.suggestions
              : defaultSuggestions()
          );
        }
      } catch {
        if (!isSubscribed) return;
        setMessages([
          {
            id: 'welcome-fallback',
            sender: 'bot',
            text: t('chatbotWelcome'),
            time: formatTime(),
          },
        ]);
        setActiveSuggestions(defaultSuggestions());
      } finally {
        if (isSubscribed) {
          setIsTyping(false);
          initialLoadDone.current = true;
        }
      }
    }

    loadBackendSession();

    return () => {
      isSubscribed = false;
      abortControllerRef.current?.abort();
    };
  }, [language, t, hasGps, location.city, defaultSuggestions]);

  const cancelGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsTyping(false);
  }, []);

  const sendMessage = useCallback(
    async (textToSend?: string, retryIdemKey?: string) => {
      let rawText = (textToSend ?? inputVal).trim();
      if (!rawText || isTyping) return;

      const isGpsActionChip =
        rawText.includes('Activer position') ||
        rawText.includes('Khaddem GPS') ||
        rawText.includes('Enable GPS') ||
        rawText.includes('تفعيل الموقع');

      let currentHasGps = locationRef.current.hasGps;
      if (isGpsActionChip) {
        setIsTyping(true);
        const granted = await requestGpsLocation();
        currentHasGps = granted;
        rawText = granted
          ? language === 'ar'
            ? 'أماكن قريبة مني'
            : language === 'en'
            ? 'Near me'
            : 'Sorties autour de moi'
          : language === 'ar'
          ? 'خروجات'
          : language === 'en'
          ? 'Outings'
          : 'Sorties';
      }

      const idemKey = retryIdemKey || makeIdempotencyKey();
      const userMsg: ChatbotMessage = {
        id: nextLocalId('user'),
        sender: 'user',
        text: rawText,
        time: formatTime(),
      };
      const streamBotId = nextLocalId('bot-stream');
      let accumulatedText = '';
      let streamBubbleAdded = false;

      const baseMessages = [...messagesRef.current, userMsg];
      messagesRef.current = baseMessages;
      setMessages(baseMessages);
      setInputVal('');
      setIsTyping(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const reply = await chatbotService.sendMessageStream(rawText, {
          hasGps: currentHasGps,
          coords: locationRef.current.coords,
          userCity: locationRef.current.city || undefined,
          lang: language,
          idempotencyKey: idemKey,
          signal: controller.signal,
          onChunk: (delta) => {
            accumulatedText += delta;
            if (!streamBubbleAdded) {
              streamBubbleAdded = true;
              const streamingMsg: ChatbotMessage = {
                id: streamBotId,
                sender: 'bot',
                text: accumulatedText,
                time: formatTime(),
              };
              const next = [...messagesRef.current, streamingMsg];
              messagesRef.current = next;
              setMessages(next);
            } else {
              setMessages((prev) =>
                prev.map((m) => (m.id === streamBotId ? { ...m, text: accumulatedText } : m))
              );
            }
          },
        });

        const freshSess = await chatbotService.getStoredSession();
        if (freshSess) {
          currentSessionRef.current = {
            sessionId: freshSess.sessionId,
            sessionToken: freshSess.sessionToken,
          };
          setActiveConversationId(freshSess.sessionId);
        }

        const botMsg = mapRawMessage(reply, messagesRef.current.length, 'bot');
        const nextMsgs = streamBubbleAdded
          ? messagesRef.current.map((m) => (m.id === streamBotId ? botMsg : m))
          : [...baseMessages, botMsg];
        messagesRef.current = nextMsgs;
        setMessages(nextMsgs);

        // Toujours synchroniser les suggestions avec la réponse courante
        setActiveSuggestions(Array.isArray(reply.suggestions) ? reply.suggestions : []);

        // Effet de bord hors du setter React
        if (currentSessionRef.current) {
          chatbotService
            .saveDiscussionToHistory({
              sessionId: currentSessionRef.current.sessionId,
              sessionToken: currentSessionRef.current.sessionToken,
              messages: nextMsgs,
              suggestions: Array.isArray(reply.suggestions) ? reply.suggestions : [],
            })
            .then(async () => {
              const fresh = await chatbotService.getConversationHistory();
              setConversations(fresh);
            })
            .catch(() => {});
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          if (streamBubbleAdded) {
            setMessages((prev) => prev.filter((m) => m.id !== streamBotId));
            messagesRef.current = messagesRef.current.filter((m) => m.id !== streamBotId);
          }
          return;
        }

        const fallbackText =
          language === 'ar'
            ? 'سامحني، ثمة مشكل في الاتصال. عاود جرب مرة أخرى !'
            : language === 'en'
            ? 'Sorry, a connection issue occurred. Please try again!'
            : 'Désolé, une petite erreur de connexion est survenue. Peux-tu réessayer ?';

        const errMsg: ChatbotMessage = {
          id: nextLocalId('bot-err'),
          sender: 'bot',
          text: fallbackText,
          time: formatTime(),
          isError: true,
          retryText: rawText,
          retryIdemKey: idemKey,
        };
        const nextMsgs = streamBubbleAdded
          ? messagesRef.current.map((m) => (m.id === streamBotId ? errMsg : m))
          : [...baseMessages, errMsg];
        messagesRef.current = nextMsgs;
        setMessages(nextMsgs);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsTyping(false);
      }
    },
    [inputVal, isTyping, language, requestGpsLocation, nextLocalId]
  );

  const resetChat = useCallback(async () => {
    cancelGeneration();
    setIsTyping(true);
    try {
      const newSession = await chatbotService.resetSession(language, {
        hasGps,
        userCity: location.city || undefined,
      });
      currentSessionRef.current = {
        sessionId: newSession.sessionId,
        sessionToken: newSession.sessionToken,
      };
      setActiveConversationId(newSession.sessionId);

      if (Array.isArray(newSession.messages) && newSession.messages.length > 0) {
        const mapped = newSession.messages.map((m, idx) =>
          mapRawMessage(m, idx, `session-${newSession.sessionId}`)
        );
        messagesRef.current = mapped;
        setMessages(mapped);
        setActiveSuggestions(Array.isArray(newSession.suggestions) ? newSession.suggestions : []);
      } else {
        const welcome: ChatbotMessage[] = [
          {
            id: nextLocalId('welcome'),
            sender: 'bot',
            text: t('chatbotWelcome'),
            time: formatTime(),
          },
        ];
        messagesRef.current = welcome;
        setMessages(welcome);
        setActiveSuggestions(defaultSuggestions());
      }

      const fresh = await chatbotService.getConversationHistory();
      setConversations(fresh);
    } catch {
      const welcome: ChatbotMessage[] = [
        {
          id: nextLocalId('welcome'),
          sender: 'bot',
          text: t('chatbotWelcome'),
          time: formatTime(),
        },
      ];
      messagesRef.current = welcome;
      setMessages(welcome);
      setActiveSuggestions(defaultSuggestions());
    } finally {
      setIsTyping(false);
    }
  }, [cancelGeneration, language, t, hasGps, location.city, defaultSuggestions, nextLocalId]);

  const openHistory = useCallback(async () => {
    try {
      const list = await chatbotService.getConversationHistory();
      setConversations(list);
    } catch {}
    setHistoryVisible(true);
  }, []);

  const closeHistory = useCallback(() => {
    setHistoryVisible(false);
  }, []);

  const startNewChat = useCallback(async () => {
    setHistoryVisible(false);
    await resetChat();
  }, [resetChat]);

  const resumeDiscussion = useCallback(async (item: ChatHistoryItem) => {
    try {
      cancelGeneration();
      setIsTyping(true);
      const restored = await chatbotService.resumeConversation(item);
      currentSessionRef.current = restored;
      setActiveConversationId(restored.sessionId);

      const mapped = (item.messages || []).map((m, idx) =>
        mapRawMessage(m, idx, `hist-${item.sessionId}`)
      );
      messagesRef.current = mapped;
      setMessages(mapped);

      if (Array.isArray(item.suggestions) && item.suggestions.length > 0) {
        setActiveSuggestions(item.suggestions);
      } else {
        const lastBot = [...mapped].reverse().find((m) => m.sender === 'bot');
        setActiveSuggestions(lastBot?.suggestions || []);
      }
    } catch (e) {
      console.warn('[useChatbot] Erreur reprise conversation:', e);
    } finally {
      setIsTyping(false);
      setHistoryVisible(false);
    }
  }, [cancelGeneration]);

  const deleteDiscussion = useCallback(
    async (idOrSessionId: string) => {
      const updated = await chatbotService.deleteConversation(idOrSessionId);
      setConversations(updated);
      if (
        activeConversationId === idOrSessionId ||
        currentSessionRef.current?.sessionId === idOrSessionId
      ) {
        await resetChat();
      }
    },
    [activeConversationId, resetChat]
  );

  const clearHistory = useCallback(async () => {
    await chatbotService.clearAllConversations();
    setConversations([]);
    setHistoryVisible(false);
    await resetChat();
  }, [resetChat]);

  const submitFeedback = useCallback(
    (messageId: string, rating: 'up' | 'down') => chatbotService.submitFeedback(messageId, rating),
    []
  );

  return {
    messages,
    isTyping,
    inputVal,
    setInputVal,
    activeSuggestions,
    sendMessage,
    cancelGeneration,
    resetChat,
    historyVisible,
    conversations,
    activeConversationId,
    openHistory,
    closeHistory,
    startNewChat,
    resumeDiscussion,
    deleteDiscussion,
    clearHistory,
    submitFeedback,
  };
}

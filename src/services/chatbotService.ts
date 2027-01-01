/**
 * chatbotService.ts
 * Service client pour l'Assistant IA KharjaBot.
 *
 * Gère le cycle de vie de la session (création, persistance, réinitialisation)
 * et les échanges bidirectionnels avec le backend (/api/chat/session, /api/chat/send).
 */

import { getApiBaseUrl, getFallbackApiUrls, setApiBaseUrl } from './apiConfig';
import { isTimeoutError } from './apiClient';
import { Storage, STORAGE_KEYS } from './storage';
import { fetchWithSessionRefresh, getAuthToken } from './authService';

export interface ChatCardItem {
  id: string;
  name: string;
  category?: string;
  city?: string;
  rating?: number;
  imageUrl?: string;
  priceLevel?: number | string;
  address?: string;
}

export interface ChatMetadata {
  intentKey?: string;
  lang?: string;
  category?: string;
  city?: string;
  cards?: ChatCardItem[];
  turnIndex?: number;
  [key: string]: any;
}

export interface ChatbotReply {
  _id?: string;
  id?: string;
  sender: 'bot';
  text: string;
  timestamp?: string | number;
  suggestions?: string[];
  metadata?: ChatMetadata;
}

export interface SessionData {
  sessionId: string;
  sessionToken: string;
}

export interface SessionInitData extends SessionData {
  session?: any;
  messages?: ChatbotReply[];
  suggestions?: string[];
}

export interface ChatHistoryItem {
  id: string;
  sessionId: string;
  sessionToken: string;
  title: string;
  preview: string;
  updatedAt: number;
  createdAt: number;
  messageCount: number;
  messages: any[];
  suggestions: string[];
}

function fetchWithTimeout(url: string, opts: RequestInit = {}, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const externalSignal = opts.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  return fetchWithSessionRefresh(url, { ...opts, signal: controller.signal }, timeoutMs).finally(() => {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  });
}

function parseSseEvents(rawText: string): Array<{ event: string; data: any }> {
  const events: Array<{ event: string; data: any }> = [];
  const blocks = rawText.split(/\r?\n\r?\n/);
  for (const block of blocks) {
    if (!block.trim()) continue;
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) continue;
    const joined = dataLines.join('\n');
    try {
      events.push({ event: eventName, data: JSON.parse(joined) });
    } catch {
      events.push({ event: eventName, data: joined });
    }
  }
  return events;
}

const MAX_HISTORY_CONVERSATIONS = 10;

function isTrustedFallbackUrl(candidate: string, activeBaseUrl: string): boolean {
  try {
    const parsed = new URL(candidate);
    const active = new URL(activeBaseUrl);
    if (parsed.origin === active.origin) return true;
    const isProd = typeof __DEV__ !== 'undefined' ? !__DEV__ : process.env.NODE_ENV === 'production';
    if (isProd) return parsed.protocol === 'https:';
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function apiChatFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  const authToken = getAuthToken();
  if (authToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const activeBaseUrl = getApiBaseUrl();

  const timeoutMs = path === '/chat/send' || path === '/chat/send/stream' ? 18000 : 8000;
  try {
    const url = `${activeBaseUrl}${path}`;
    const response = await fetchWithTimeout(url, { ...options, headers }, timeoutMs);
    return response;
  } catch (err: any) {
    if (err?.name === 'AbortError' || isTimeoutError(err)) {
      throw err;
    }
    const fallbacks = getFallbackApiUrls();
    for (const candidate of fallbacks) {
      if (candidate === activeBaseUrl || !isTrustedFallbackUrl(candidate, activeBaseUrl)) continue;
      try {
        const testUrl = `${candidate}${path}`;
        const res = await fetchWithTimeout(testUrl, { ...options, headers }, 3000);
        if (res.ok || res.status < 500) {
          setApiBaseUrl(candidate);
          return res;
        }
      } catch {
        // Ignorer et essayer le suivant
      }
    }
    throw err;
  }
}

export const chatbotService = {
  async getStoredSession(): Promise<{ sessionId: string; sessionToken: string } | null> {
    const storedId = await Storage.getItem(STORAGE_KEYS.CHAT_SESSION_ID);
    const storedToken = await Storage.getItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);
    if (storedId && storedToken) {
      return { sessionId: storedId, sessionToken: storedToken };
    }
    return null;
  },

  /**
   * Récupère la session active stockée ou en initialise une nouvelle auprès du serveur.
   * Récupère également le message d'accueil et les suggestions initiales du serveur.
   */
  async getOrCreateSession(
    language = 'fr',
    forceNew = false,
    options?: { hasGps?: boolean; userCity?: string }
  ): Promise<SessionInitData> {
    if (!forceNew) {
      const storedId = await Storage.getItem(STORAGE_KEYS.CHAT_SESSION_ID);
      const storedToken = await Storage.getItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);

      if (storedId && storedToken) {
        // Valide la session existante auprès du serveur
        try {
          const res = await apiChatFetch('/chat/session', {
            method: 'POST',
            headers: {
              'x-chat-session-token': storedToken,
            },
            body: JSON.stringify({
              sessionId: storedId,
              language,
              hasGps: Boolean(options?.hasGps),
              userCity: options?.userCity || undefined,
            }),
          });

          if (res.ok) {
            const data = await res.json();
            if (data.success && data.session) {
              const realSessionId = data.session.sessionId || storedId;
              const msgs = data.session.messages || [];
              const lastMsg = msgs[msgs.length - 1];
              return {
                sessionId: realSessionId,
                sessionToken: storedToken,
                session: data.session,
                messages: msgs,
                suggestions: data.suggestions || lastMsg?.suggestions || [],
              };
            }
          } else if (res.status === 404) {
            await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_ID);
            await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);
          }
        } catch {
          // En cas de panne temporaire du réseau, conserver la session locale
          return { sessionId: storedId, sessionToken: storedToken };
        }
      }
    }

    // Créer une nouvelle session avec la langue demandée
    const createRes = await apiChatFetch('/chat/session', {
      method: 'POST',
      body: JSON.stringify({
        language,
        hasGps: Boolean(options?.hasGps),
        userCity: options?.userCity || undefined,
      }),
    });

    if (!createRes.ok) {
      throw new Error(`Impossible d'initialiser la session de chat (${createRes.status})`);
    }

    const createData = await createRes.json();
    const sessionId = createData.session?.sessionId || createData.session?.id || createData.session?._id;
    const sessionToken = createData.sessionToken;

    if (!sessionId || !sessionToken) {
      throw new Error('Réponse invalide lors de la création de session chat.');
    }

    await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_ID, sessionId);
    await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_TOKEN, sessionToken);

    const msgs = createData.session?.messages || [];
    const lastMsg = msgs[msgs.length - 1];

    return {
      sessionId,
      sessionToken,
      session: createData.session,
      messages: msgs,
      suggestions: createData.suggestions || lastMsg?.suggestions || [],
    };
  },

  /**
   * Prépare le contexte commun d'envoi (validation, session active, clé d'idempotence).
   */
  async _prepareSend(
    text: string,
    options?: {
      hasGps?: boolean;
      coords?: any;
      userCity?: string;
      lang?: string;
      idempotencyKey?: string;
      signal?: AbortSignal;
    }
  ): Promise<{
    cleanText: string;
    activeLang: string;
    idemKey: string;
    session: { sessionId: string; sessionToken: string };
    buildBody: (sess: { sessionId: string; sessionToken: string }) => string;
    buildHeaders: (sess: { sessionId: string; sessionToken: string }, extra?: Record<string, string>) => Record<string, string>;
  }> {
    const cleanText = text.trim();
    if (!cleanText) {
      throw new Error('Le message ne peut pas être vide.');
    }

    const activeLang = options?.lang || 'fr';
    const stored = await this.getStoredSession();
    const session = stored
      ? { sessionId: stored.sessionId, sessionToken: stored.sessionToken }
      : await this.getOrCreateSession(activeLang, false, options);

    const idemKey = options?.idempotencyKey || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    return {
      cleanText,
      activeLang,
      idemKey,
      session,
      buildBody: (sess) =>
        JSON.stringify({
          sessionId: sess.sessionId,
          text: cleanText,
          hasGps: Boolean(options?.hasGps),
          coords: options?.coords || null,
          userCity: options?.userCity || undefined,
          lang: activeLang,
        }),
      buildHeaders: (sess, extra = {}) => ({
        'x-chat-session-token': sess.sessionToken,
        'Idempotency-Key': idemKey,
        'X-Request-Id': idemKey,
        ...extra,
      }),
    };
  },

  /**
   * Envoie un message utilisateur à KharjaBot et retourne la réponse générée.
   */
  async sendMessage(
    text: string,
    options?: {
      hasGps?: boolean;
      coords?: any;
      userCity?: string;
      lang?: string;
      idempotencyKey?: string;
      signal?: AbortSignal;
    }
  ): Promise<ChatbotReply> {
    const ctx = await this._prepareSend(text, options);
    const postSend = (sess: { sessionId: string; sessionToken: string }) =>
      apiChatFetch('/chat/send', {
        method: 'POST',
        headers: ctx.buildHeaders(sess),
        body: ctx.buildBody(sess),
        signal: options?.signal,
      });

    let res = await postSend(ctx.session);
    if (res.status === 404) {
      const renewed = await this.getOrCreateSession(ctx.activeLang, true, options);
      res = await postSend(renewed);
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Erreur serveur (${res.status})`);
    }

    const data = await res.json();
    if (!data.success || !data.reply) {
      throw new Error('Réponse chatbot inattendue.');
    }

    return data.reply as ChatbotReply;
  },

  /**
   * Envoie un message via SSE (/chat/send/stream) avec affichage progressif des fragments.
   * Compatible ReadableStream (web / fetch streaming) et fallback texte SSE (Hermes / RN).
   */
  async sendMessageStream(
    text: string,
    options?: {
      hasGps?: boolean;
      coords?: any;
      userCity?: string;
      lang?: string;
      idempotencyKey?: string;
      signal?: AbortSignal;
      onChunk?: (delta: string) => void;
    }
  ): Promise<ChatbotReply> {
    const ctx = await this._prepareSend(text, options);
    const postStream = (sess: { sessionId: string; sessionToken: string }) =>
      apiChatFetch('/chat/send/stream', {
        method: 'POST',
        headers: ctx.buildHeaders(sess, { Accept: 'text/event-stream' }),
        body: ctx.buildBody(sess),
        signal: options?.signal,
      });

    let res = await postStream(ctx.session);
    if (res.status === 404) {
      const renewed = await this.getOrCreateSession(ctx.activeLang, true, options);
      res = await postStream(renewed);
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Erreur serveur (${res.status})`);
    }

    const contentType = res.headers?.get?.('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!data.success || !data.reply) throw new Error('Réponse chatbot inattendue.');
      return data.reply as ChatbotReply;
    }

    let finalReply: ChatbotReply | null = null;
    const handleEvents = (events: Array<{ event: string; data: any }>) => {
      for (const ev of events) {
        if (ev.event === 'chunk' && typeof ev.data?.delta === 'string') {
          options?.onChunk?.(ev.data.delta);
        } else if (ev.event === 'done' && ev.data?.reply) {
          finalReply = ev.data.reply as ChatbotReply;
        } else if (ev.event === 'error') {
          throw new Error(ev.data?.message || 'Erreur pendant le streaming.');
        }
      }
    };

    const reader = (res as any).body?.getReader?.();
    if (reader && typeof TextDecoder !== 'undefined') {
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lastSep = buffer.lastIndexOf('\n\n');
        if (lastSep !== -1) {
          const ready = buffer.slice(0, lastSep + 2);
          buffer = buffer.slice(lastSep + 2);
          handleEvents(parseSseEvents(ready));
        }
      }
      if (buffer.trim()) handleEvents(parseSseEvents(buffer));
    } else {
      const rawText = await res.text();
      handleEvents(parseSseEvents(rawText));
    }

    if (!finalReply) {
      throw new Error('Réponse streaming incomplète.');
    }
    return finalReply;
  },

  async submitFeedback(messageId: string, rating: 'up' | 'down', reason?: string): Promise<boolean> {
    const stored = await this.getStoredSession();
    if (!stored) return false;
    try {
      const res = await apiChatFetch('/chat/feedback', {
        method: 'POST',
        headers: { 'x-chat-session-token': stored.sessionToken },
        body: JSON.stringify({
          sessionId: stored.sessionId,
          messageId,
          rating,
          reason,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  /**
   * Réinitialise complètement la session de chat (nouvelle conversation).
   */
  async resetSession(
    language = 'fr',
    options?: { hasGps?: boolean; userCity?: string }
  ): Promise<SessionInitData> {
    await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_ID);
    await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);
    return this.getOrCreateSession(language, true, options);
  },

  /**
   * Récupère la liste de l'historique des discussions sauvegardées.
   */
  async getConversationHistory(): Promise<ChatHistoryItem[]> {
    try {
      const raw = await Storage.getItem(STORAGE_KEYS.CHAT_CONVERSATION_HISTORY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  /**
   * Sauvegarde ou met à jour une discussion dans l'historique local.
   */
  async saveDiscussionToHistory(item: {
    sessionId: string;
    sessionToken: string;
    messages: any[];
    suggestions?: string[];
    title?: string;
  }): Promise<void> {
    if (!item.sessionId || !item.messages || item.messages.length === 0) return;

    try {
      const history = await this.getConversationHistory();
      const existingIndex = history.findIndex((h) => h.sessionId === item.sessionId);

      // Calculer un titre pertinent basé sur le premier message utilisateur
      let computedTitle = item.title || '';
      if (!computedTitle) {
        const firstUserMsg = item.messages.find((m: any) => m.sender === 'user');
        if (firstUserMsg && typeof firstUserMsg.text === 'string' && firstUserMsg.text.trim()) {
          const clean = firstUserMsg.text.trim();
          computedTitle = clean.length > 38 ? clean.substring(0, 35) + '...' : clean;
        } else {
          computedTitle = 'Discussion KharjaBot';
        }
      }

      // Calculer un aperçu textuel basé sur le dernier message
      const lastMsg = item.messages[item.messages.length - 1];
      const previewText =
        typeof lastMsg?.text === 'string'
          ? (lastMsg.text.trim().length > 70
              ? lastMsg.text.trim().substring(0, 67) + '...'
              : lastMsg.text.trim())
          : '';

      const now = Date.now();
      const historyEntry: ChatHistoryItem = {
        id: existingIndex >= 0 ? history[existingIndex].id : `chat-${item.sessionId}-${now}`,
        sessionId: item.sessionId,
        sessionToken: '',
        title: computedTitle,
        preview: previewText,
        updatedAt: now,
        createdAt: existingIndex >= 0 ? history[existingIndex].createdAt : now,
        messageCount: item.messages.length,
        messages: item.messages,
        suggestions: item.suggestions || [],
      };

      let updatedList: ChatHistoryItem[];
      if (existingIndex >= 0) {
        updatedList = [
          historyEntry,
          ...history.filter((_, idx) => idx !== existingIndex),
        ];
      } else {
        updatedList = [historyEntry, ...history];
      }

      // Aligner la limite d'historique sur la limite SecureStore (10 discussions + 10 tokens)
      const capped = updatedList.slice(0, MAX_HISTORY_CONVERSATIONS);
      await Storage.setItem(STORAGE_KEYS.CHAT_CONVERSATION_HISTORY, JSON.stringify(capped));

      if (item.sessionToken) {
        const tokenMap = (await Storage.getJson<Record<string, string>>(STORAGE_KEYS.CHAT_HISTORY_TOKENS)) || {};
        tokenMap[item.sessionId] = item.sessionToken;
        const activeIds = new Set(capped.map((h) => h.sessionId));
        const pruned: Record<string, string> = {};
        for (const [sid, tok] of Object.entries(tokenMap)) {
          if (activeIds.has(sid) && tok) pruned[sid] = tok;
        }
        await Storage.setJson(STORAGE_KEYS.CHAT_HISTORY_TOKENS, pruned);
      }
    } catch (e) {
      console.warn('[chatbotService] Erreur lors de la sauvegarde de l\'historique:', e);
    }
  },

  /**
   * Supprime une discussion spécifique (localement + suppression serveur best-effort).
   */
  async deleteConversation(idOrSessionId: string): Promise<ChatHistoryItem[]> {
    try {
      const history = await this.getConversationHistory();
      const removed = history.filter(
        (h) => h.id === idOrSessionId || h.sessionId === idOrSessionId
      );
      const filtered = history.filter(
        (h) => h.id !== idOrSessionId && h.sessionId !== idOrSessionId
      );
      const tokenMap = (await Storage.getJson<Record<string, string>>(STORAGE_KEYS.CHAT_HISTORY_TOKENS)) || {};
      const activeSess = await this.getStoredSession();

      for (const r of removed) {
        const tok =
          tokenMap[r.sessionId] ||
          (activeSess?.sessionId === r.sessionId ? activeSess.sessionToken : '');
        if (r.sessionId && tok) {
          await apiChatFetch(`/chat/session/${encodeURIComponent(r.sessionId)}`, {
            method: 'DELETE',
            headers: { 'x-chat-session-token': tok },
          }).catch(() => {});
        }
        delete tokenMap[r.sessionId];
      }

      await Storage.setItem(STORAGE_KEYS.CHAT_CONVERSATION_HISTORY, JSON.stringify(filtered));
      await Storage.setJson(STORAGE_KEYS.CHAT_HISTORY_TOKENS, tokenMap);
      return filtered;
    } catch {
      return [];
    }
  },

  /**
   * Efface l'intégralité de l'historique des discussions (local + serveur si connecté).
   */
  async clearAllConversations(): Promise<void> {
    try {
      await apiChatFetch('/chat/sessions', { method: 'DELETE' }).catch(() => {});
      await Storage.removeItem(STORAGE_KEYS.CHAT_CONVERSATION_HISTORY);
      await Storage.removeItem(STORAGE_KEYS.CHAT_HISTORY_TOKENS);
      await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_ID);
      await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);
    } catch (e) {
      console.warn('[chatbotService] Erreur lors de la suppression de l\'historique:', e);
    }
  },

  /**
   * Charge et restaure une discussion passée comme session active.
   * Si aucun token n'existe pour cette session, efface l'ancien token actif pour éviter toute fuite inter-session.
   */
  async resumeConversation(item: ChatHistoryItem): Promise<{ sessionId: string; sessionToken: string }> {
    if (!item.sessionId) return { sessionId: '', sessionToken: '' };
    await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_ID, item.sessionId);
    const tokenMap = (await Storage.getJson<Record<string, string>>(STORAGE_KEYS.CHAT_HISTORY_TOKENS)) || {};
    const resolvedToken = item.sessionToken || tokenMap[item.sessionId] || '';
    if (resolvedToken) {
      await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_TOKEN, resolvedToken);
    } else {
      await Storage.removeItem(STORAGE_KEYS.CHAT_SESSION_TOKEN);
    }
    return { sessionId: item.sessionId, sessionToken: resolvedToken };
  },

  async getMemories(): Promise<Array<{ key: string; value: any; category?: string; updatedAt?: string }>> {
    const res = await apiChatFetch('/chat/memory', { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Impossible de charger la mémoire (${res.status})`);
    }
    const data = await res.json();
    return Array.isArray(data?.memories) ? data.memories : [];
  },

  async saveMemory(key: string, value: any, category = 'preference'): Promise<boolean> {
    const res = await apiChatFetch('/chat/memory', {
      method: 'PUT',
      body: JSON.stringify({ key, value, category }),
    });
    return res.ok;
  },

  async deleteMemory(key: string): Promise<boolean> {
    const res = await apiChatFetch(`/chat/memory/${encodeURIComponent(key)}`, { method: 'DELETE' });
    return res.ok;
  },

  async clearMemories(): Promise<boolean> {
    const res = await apiChatFetch('/chat/memory', { method: 'DELETE' });
    return res.ok;
  },
};


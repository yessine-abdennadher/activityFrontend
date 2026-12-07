import test from 'node:test';
import assert from 'node:assert/strict';
import { Storage, STORAGE_KEYS } from '../../services/storage';
import { chatbotService } from '../../services/chatbotService';

test('G2 - CHAT_SESSION_TOKEN passe par SecureStore et saveDiscussionToHistory ne stocke aucun sessionToken en clair', async () => {
  globalThis.__MOCK_PLATFORM_OS__ = 'android';
  globalThis.__MOCK_ASYNC_STORAGE__.clear();
  globalThis.__MOCK_SECURE_STORE__.clear();

  await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_TOKEN, 'secret-chat-token-xyz');
  assert.equal(globalThis.__MOCK_SECURE_STORE__.get(STORAGE_KEYS.CHAT_SESSION_TOKEN), 'secret-chat-token-xyz');
  assert.equal(globalThis.__MOCK_ASYNC_STORAGE__.get(STORAGE_KEYS.CHAT_SESSION_TOKEN), undefined);

  await chatbotService.saveDiscussionToHistory({
    sessionId: 'sess-hist-1',
    sessionToken: 'secret-chat-token-xyz',
    messages: [{ id: 'm1', sender: 'user', text: 'Café à Sfax', time: '20:00' }],
    suggestions: ['Gremda'],
  });

  const rawHist = globalThis.__MOCK_ASYNC_STORAGE__.get(STORAGE_KEYS.CHAT_CONVERSATION_HISTORY);
  assert.ok(rawHist, 'Historique enregistré dans AsyncStorage');
  assert.ok(!rawHist.includes('secret-chat-token-xyz'), 'sessionToken ne doit jamais apparaitre en clair dans AsyncStorage');
});

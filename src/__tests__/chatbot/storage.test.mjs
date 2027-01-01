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

test('G2b - historique aligné à 10 sessions et resumeConversation efface un ancien token si manquant', async () => {
  globalThis.__MOCK_PLATFORM_OS__ = 'android';
  globalThis.__MOCK_ASYNC_STORAGE__.clear();
  globalThis.__MOCK_SECURE_STORE__.clear();

  for (let i = 1; i <= 12; i += 1) {
    await chatbotService.saveDiscussionToHistory({
      sessionId: `sess-${i}`,
      sessionToken: `tok-${i}`,
      messages: [{ id: `m-${i}`, sender: 'user', text: `Msg ${i}`, time: '12:00' }],
    });
  }

  const history = await chatbotService.getConversationHistory();
  assert.equal(history.length, 10, 'Historique plafonné à 10 sessions pour rester aligné avec les tokens SecureStore');

  const tokenMap = await Storage.getJson(STORAGE_KEYS.CHAT_HISTORY_TOKENS);
  assert.equal(Object.keys(tokenMap).length, 10);
  for (const h of history) {
    assert.ok(tokenMap[h.sessionId], `Token manquant pour ${h.sessionId}`);
  }

  await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_TOKEN, 'stale-token');
  const restored = await chatbotService.resumeConversation({
    id: 'orphan-id',
    sessionId: 'orphan-sess',
    sessionToken: '',
    title: 'Orphan',
    preview: '',
    updatedAt: Date.now(),
    createdAt: Date.now(),
    messageCount: 0,
    messages: [],
    suggestions: [],
  });
  assert.equal(restored.sessionToken, '');
  assert.equal(await Storage.getItem(STORAGE_KEYS.CHAT_SESSION_TOKEN), null, 'Ancien token actif doit être effacé');
});

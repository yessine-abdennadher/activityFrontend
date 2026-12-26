import test from 'node:test';
import assert from 'node:assert/strict';
import { chatbotService } from '../../services/chatbotService';
import { Storage, STORAGE_KEYS } from '../../services/storage';

test('G3 - chatbotService: Idempotency-Key, recréation sur 404, AbortError immédiat et submitFeedback', async () => {
  globalThis.__MOCK_ASYNC_STORAGE__.clear();
  globalThis.__MOCK_SECURE_STORE__.clear();
  await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_ID, 'old-sess');
  await Storage.setItem(STORAGE_KEYS.CHAT_SESSION_TOKEN, 'old-tok');

  const origFetch = globalThis.fetch;
  const calls = [];

  try {
    let sendAttempt = 0;
    globalThis.fetch = async (url, init) => {
      const rawHeaders = init?.headers;
      const headers = rawHeaders instanceof Headers ? Object.fromEntries(rawHeaders.entries()) : (rawHeaders || {});
      const body = init?.body ? JSON.parse(init.body) : null;
      calls.push({ url: String(url), headers, body });

      if (String(url).endsWith('/chat/session')) {
        return new Response(
          JSON.stringify({ success: true, session: { sessionId: 'new-sess', messages: [] }, sessionToken: 'new-tok', suggestions: [] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (String(url).endsWith('/chat/send')) {
        sendAttempt += 1;
        if (sendAttempt === 1) {
          return new Response(JSON.stringify({ success: false }), { status: 404 });
        }
        return new Response(
          JSON.stringify({ success: true, reply: { _id: 'srv-msg-99', sender: 'bot', text: 'Voici 2 cafés', metadata: { introText: 'Voici 2 cafés' } } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (String(url).endsWith('/chat/feedback')) {
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response('{}', { status: 404 });
    };

    const reply = await chatbotService.sendMessage('Café à Sfax', { lang: 'fr' });
    assert.equal(reply._id, 'srv-msg-99');
    const sendCalls = calls.filter((c) => c.url.endsWith('/chat/send'));
    assert.equal(sendCalls.length, 2);
    assert.ok(sendCalls[0].headers['idempotency-key'] || sendCalls[0].headers['Idempotency-Key'], 'Idempotency-Key doit être envoyé');

    await chatbotService.submitFeedback('srv-msg-99', 'up');
    const fbCall = calls.find((c) => c.url.endsWith('/chat/feedback'));
    assert.ok(fbCall);
    assert.equal(fbCall.body.messageId, 'srv-msg-99');
    assert.equal(fbCall.body.rating, 'up');

    let fetchCountOnAbort = 0;
    globalThis.fetch = async () => {
      fetchCountOnAbort += 1;
      const err = new Error('Aborted');
      err.name = 'AbortError';
      throw err;
    };
    await assert.rejects(
      () => chatbotService.sendMessage('Test timeout', { lang: 'fr' }),
      (err) => err?.code === 'TIMEOUT' || /expiré|Aborted/.test(String(err?.message || ''))
    );
    assert.equal(fetchCountOnAbort, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

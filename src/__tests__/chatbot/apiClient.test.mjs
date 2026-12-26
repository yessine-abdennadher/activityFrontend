import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  fetchWithTimeout,
  isNetworkError,
  isTimeoutError,
  normalizeApiError,
  parseApiError,
  statusToErrorCode,
} from '../../services/apiClient.ts';

test('API-03/04/12 - statusToErrorCode, parseApiError et normalizeApiError', async () => {
  assert.equal(statusToErrorCode(401), 'UNAUTHORIZED');
  assert.equal(statusToErrorCode(403), 'FORBIDDEN');
  assert.equal(statusToErrorCode(404), 'NOT_FOUND');
  assert.equal(statusToErrorCode(429), 'RATE_LIMITED');
  assert.equal(statusToErrorCode(500), 'SERVER');

  const res503 = new Response(JSON.stringify({ message: 'Service indisponible' }), { status: 503 });
  const err503 = await parseApiError(res503);
  assert.ok(err503 instanceof ApiError);
  assert.equal(err503.code, 'SERVER');
  assert.equal(err503.status, 503);
  assert.equal(err503.retryable, true);
  assert.equal(err503.message, 'Service indisponible');

  const netErr = normalizeApiError(new TypeError('Failed to fetch'));
  assert.equal(netErr.code, 'NETWORK');
  assert.equal(isNetworkError(netErr), true);

  const abortErr = normalizeApiError(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
  assert.equal(abortErr.code, 'TIMEOUT');
  assert.equal(isTimeoutError(abortErr), true);
});

test('API-04 - fetchWithTimeout leve ApiError TIMEOUT en cas de depassement', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (_url, opts) =>
    new Promise((_resolve, reject) => {
      opts.signal.addEventListener('abort', () => {
        reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      });
    });

  try {
    await assert.rejects(
      () => fetchWithTimeout('https://example.com/slow', {}, 25),
      (err) => err instanceof ApiError && err.code === 'TIMEOUT' && err.retryable === true
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

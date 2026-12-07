import test from 'node:test';
import assert from 'node:assert/strict';

test('G1 - apiConfig: prod requiert https://, pas de fallback IP locale, web suit window.location.protocol', async () => {
  const prevDev = globalThis.__DEV__;
  const prevEnv = process.env.EXPO_PUBLIC_API_URL;
  const prevWin = globalThis.window;

  try {
    globalThis.__DEV__ = false;
    delete process.env.EXPO_PUBLIC_API_URL;
    globalThis.__MOCK_PLATFORM_OS__ = 'android';
    const modNoEnv = await import(`../../services/apiConfig.ts?case=noenv-${Date.now()}`);
    assert.throws(() => modNoEnv.getApiBaseUrl(), /https:\/\//);

    process.env.EXPO_PUBLIC_API_URL = 'http://api.tfarhida.tn/api';
    const modHttp = await import(`../../services/apiConfig.ts?case=http-${Date.now()}`);
    assert.throws(() => modHttp.getApiBaseUrl(), /https:\/\//);

    process.env.EXPO_PUBLIC_API_URL = 'https://api.tfarhida.tn/api';
    const modHttps = await import(`../../services/apiConfig.ts?case=https-${Date.now()}`);
    assert.equal(modHttps.getApiBaseUrl(), 'https://api.tfarhida.tn/api');
    assert.deepEqual(modHttps.getFallbackApiUrls(), ['https://api.tfarhida.tn/api']);

    globalThis.__DEV__ = true;
    globalThis.__MOCK_PLATFORM_OS__ = 'web';
    globalThis.window = {
      location: { hostname: 'app.tfarhida.tn', protocol: 'https:' },
      localStorage: { getItem: () => null, setItem: () => {} },
    };
    const modWeb = await import(`../../services/apiConfig.ts?case=web-${Date.now()}`);
    modWeb.setApiBaseUrl('http://192.168.100.9:5000/api');
    assert.equal(modWeb.getApiBaseUrl(), 'https://app.tfarhida.tn:5000/api');
  } finally {
    globalThis.__DEV__ = prevDev;
    if (prevEnv === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = prevEnv;
    globalThis.window = prevWin;
  }
});

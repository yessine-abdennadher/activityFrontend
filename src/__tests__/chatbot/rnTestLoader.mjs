import { registerHooks } from 'node:module';

globalThis.__DEV__ = true;
globalThis.__MOCK_ASYNC_STORAGE__ = new Map();
globalThis.__MOCK_SECURE_STORE__ = new Map();
globalThis.__MOCK_PLATFORM_OS__ = 'android';

const STUBS = {
  'react-native': `
    export const Platform = {
      get OS() { return globalThis.__MOCK_PLATFORM_OS__ || 'android'; },
      select(obj) { return obj[this.OS] ?? obj.default; },
    };
    export const Linking = { canOpenURL: async () => true, openURL: async () => true };
    export const Share = { share: async () => ({ action: 'sharedAction' }) };
    export const Alert = { alert: () => {} };
  `,
  'expo-secure-store': `
    export async function getItemAsync(k) { return globalThis.__MOCK_SECURE_STORE__.get(k) ?? null; }
    export async function setItemAsync(k, v) { globalThis.__MOCK_SECURE_STORE__.set(k, v); }
    export async function deleteItemAsync(k) { globalThis.__MOCK_SECURE_STORE__.delete(k); }
  `,
  '@react-native-async-storage/async-storage': `
    export default {
      async getItem(k) { return globalThis.__MOCK_ASYNC_STORAGE__.get(k) ?? null; },
      async setItem(k, v) { globalThis.__MOCK_ASYNC_STORAGE__.set(k, v); },
      async removeItem(k) { globalThis.__MOCK_ASYNC_STORAGE__.delete(k); },
    };
  `,
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (STUBS[specifier]) {
      return { url: `stub:${specifier}`, shortCircuit: true };
    }
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[a-z]+$/i.test(specifier)) {
      for (const ext of ['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx', '/index.js']) {
        try {
          return nextResolve(`${specifier}${ext}`, context);
        } catch {}
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('stub:')) {
      const key = url.slice('stub:'.length);
      return { format: 'module', source: STUBS[key], shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

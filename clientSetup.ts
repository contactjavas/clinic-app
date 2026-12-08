import { onHydrationEnd } from 'solid-js';
import { configureServerFunctionsClient } from '@solidjs/web/server-functions/client';
import { initThemeFromClient } from './services/themeService';
import { getSessionToken, restoreSessionFromCookie } from './services/authService';
import { initLanguageFromClient } from './services/i18nService';
import { initSyncMonitor } from './services/syncService';
import { initStorageSyncClient } from './services/storageSyncService';
import { initPwaInstallListener } from './services/pwaInstallService';

// Allow temporary fetch overrides during SolidJS v2 hydration tracing when host defines getter-only window.fetch
if (typeof window !== 'undefined') {
  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && desc.get && !desc.set && desc.configurable) {
      const originalGet = desc.get;
      let override: typeof window.fetch | null = null;
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        enumerable: desc.enumerable ?? true,
        get() {
          return override ?? originalGet.call(window);
        },
        set(next: typeof window.fetch) {
          const currentOriginal = originalGet.call(window);
          override = next === currentOriginal ? null : next;
        },
      });
    }
  } catch {
    // Host locked window.fetch; Vite plugin guards subFetch safely.
  }

  configureServerFunctionsClient({
    prepareRequest(init) {
      const headers = new Headers(init.headers);
      headers.set('X-Requested-With', 'SolidServerFunction');
      const token = getSessionToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return { ...init, credentials: 'same-origin', headers };
    },
  });
}

function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register('/sw.js', { scope: '/' })
    .catch((err) => {
      console.warn('Service worker registration skipped:', err);
    });
}

onHydrationEnd(() => {
  initThemeFromClient();
  initLanguageFromClient();
  initSyncMonitor();
  initStorageSyncClient();
  initPwaInstallListener();
  registerServiceWorker();
  void restoreSessionFromCookie();
});

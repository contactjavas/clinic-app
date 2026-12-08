import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const [deferredPrompt, setDeferredPrompt] = createSignal<BeforeInstallPromptEvent | null>(null);
const [isInstalled, setIsInstalled] = createSignal(false);
const [isIOS, setIsIOS] = createSignal(false);

let initialized = false;

export const initPwaInstallListener = () => {
  if (isServer || initialized) return;
  initialized = true;

  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  setIsInstalled(standalone);

  const ua = window.navigator.userAgent.toLowerCase();
  setIsIOS(/iphone|ipad|ipod/.test(ua));

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    setDeferredPrompt(e as BeforeInstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => {
    setIsInstalled(true);
    setDeferredPrompt(null);
  });
};

export const usePwaInstallState = () => ({
  isInstallable: () => Boolean(deferredPrompt()),
  isInstalled,
  isIOS,
  install: async (): Promise<boolean> => {
    const promptEvent = deferredPrompt();
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  },
});

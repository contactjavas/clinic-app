import { createMemo, createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme';
const [themeMode, setThemeModeSignal] = createSignal<ThemeMode>('system');
const [systemPrefersDark, setSystemPrefersDark] = createSignal(false);

const applyBodyClass = (mode: ThemeMode) => {
  if (isServer || !document.body) return;
  document.body.classList.remove('theme-dark', 'theme-light');
  if (mode === 'dark') {
    document.body.classList.add('theme-dark');
  } else if (mode === 'light') {
    document.body.classList.add('theme-light');
  }
};

export const initThemeFromClient = () => {
  if (isServer) return;
  const stored = localStorage.getItem(STORAGE_KEY);
  const initial: ThemeMode = stored === 'dark' || stored === 'light' ? stored : 'system';
  setThemeModeSignal(initial);
  applyBodyClass(initial);

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', (e) => {
      setSystemPrefersDark(e.matches);
    });
  }
};

export const setThemeMode = (mode: ThemeMode) => {
  if (isServer) return;
  setThemeModeSignal(mode);
  if (mode === 'system') {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, mode);
  }
  applyBodyClass(mode);
};

const effectiveDark = createMemo(
  () => themeMode() === 'dark' || (themeMode() === 'system' && systemPrefersDark())
);

export const toggleThemeMode = () => {
  setThemeMode(effectiveDark() ? 'light' : 'dark');
};

export const useThemeMode = () => themeMode;
export const useIsDarkMode = () => effectiveDark;

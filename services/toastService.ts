import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

const [toasts, setToasts] = createSignal<ToastItem[]>([]);

export const dismissToast = (id: string) => {
  if (isServer) return;
  setToasts((prev) => prev.filter((item) => item.id !== id));
};

export const showToast = (message: string, variant: ToastVariant = 'info', durationMs = 4000) => {
  if (isServer) return;
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  setToasts((prev) => [...prev, { id, message, variant }]);

  if (durationMs > 0) {
    setTimeout(() => {
      dismissToast(id);
    }, durationMs);
  }
};

export const useToasts = () => toasts;

import { For } from 'solid-js';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide';
import { dismissToast, useToasts, type ToastVariant } from '../../services/toastService';
import Icon from './Icon';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: 'bg-emerald-600 text-white border-emerald-500',
  error: 'bg-rose-600 text-white border-rose-500',
  warning: 'bg-amber-500 text-white border-amber-400',
  info: 'bg-slate-900 text-white border-slate-700',
};

const VARIANT_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastContainer() {
  const toasts = useToasts();

  return (
    <div
      data-component="ToastContainer"
      class="fixed bottom-20 md:bottom-6 right-4 z-[200] flex flex-col gap-3 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <For each={toasts()}>
        {(toast) => (
          <div
            class={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-glow animate-slide-up ${VARIANT_STYLES[toast.variant]}`}
          >
            <Icon icon={VARIANT_ICONS[toast.variant]} size={18} class="shrink-0 mt-0.5" />
            <p class="text-xs font-bold leading-relaxed flex-1 whitespace-pre-line">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              class="opacity-75 hover:opacity-100 p-0.5"
            >
              <Icon icon={X} size={14} />
            </button>
          </div>
        )}
      </For>
    </div>
  );
}

export default ToastContainer;

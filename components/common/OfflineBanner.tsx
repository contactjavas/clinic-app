import { Show } from 'solid-js';
import { CloudOff, RefreshCw } from 'lucide';
import { syncService, usePendingSyncCount, useSyncStatus } from '../../services/syncService';
import { getTranslation, useLanguage } from '../../services/i18nService';
import Icon from './Icon';

export function OfflineBanner() {
  const status = useSyncStatus();
  const pending = usePendingSyncCount();
  const lang = useLanguage();

  const shouldShow = () => status() !== 'online' || pending() > 0;

  return (
    <Show when={shouldShow()}>
      <div
        data-component="OfflineBanner"
        class={`fixed bottom-20 lg:bottom-6 left-4 z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border shadow-glow text-xs font-black print:hidden ${
          status() === 'offline'
            ? 'bg-amber-600 text-white border-amber-500'
            : 'bg-surface text-main border-emerald-500/40'
        }`}
      >
        <Icon
          icon={status() === 'offline' ? CloudOff : RefreshCw}
          size={15}
          class={status() === 'syncing' ? 'animate-spin text-emerald-500' : ''}
        />
        <span>
          {status() === 'offline'
            ? `${getTranslation(lang(), 'offline_mode')}${pending() > 0 ? ` (${pending()} antrean)` : ''}`
            : status() === 'syncing'
            ? `Menyinkronkan ${pending()} antrean...`
            : `${pending()} perubahan menunggu sinkronisasi`}
        </span>
        <Show when={status() === 'online' && pending() > 0}>
          <button
            type="button"
            onClick={() => void syncService.flushQueue()}
            class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] uppercase tracking-wider"
          >
            Sync
          </button>
        </Show>
      </div>
    </Show>
  );
}

export default OfflineBanner;

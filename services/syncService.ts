import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';
import {
  countOfflineMutations,
  enqueueOfflineMutation,
  listOfflineMutations,
  removeOfflineMutation,
  updateOfflineMutationError,
  type QueuedMutation,
} from './offlineQueueDb';
import { showToast } from './toastService';

export type SyncStatus = 'online' | 'offline' | 'syncing';
export type SyncReplayHandler = (mutation: QueuedMutation) => Promise<void>;

const [syncStatus, setSyncStatus] = createSignal<SyncStatus>('online');
const [pendingCount, setPendingCount] = createSignal(0);

let replayHandler: SyncReplayHandler | null = null;
let onFlushCompleteCallback: (() => Promise<void>) | null = null;
let monitorInitialized = false;
let flushing = false;

export const registerSyncReplayHandler = (
  handler: SyncReplayHandler,
  onComplete?: () => Promise<void>
) => {
  replayHandler = handler;
  onFlushCompleteCallback = onComplete ?? null;
  if (!isServer && navigator.onLine) {
    void syncService.flushQueue();
  }
};

export const isLikelyOfflineError = (err: unknown): boolean => {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (err instanceof TypeError) {
    const msg = err.message.toLowerCase();
    return msg.includes('fetch') || msg.includes('network') || msg.includes('failed');
  }
  return false;
};

async function refreshPendingCount() {
  if (isServer) return;
  const count = await countOfflineMutations();
  setPendingCount(count);
}

export const syncService = {
  async queueMutation(
    action: string,
    table: string,
    payload: Record<string, unknown>
  ): Promise<QueuedMutation | null> {
    if (isServer) return null;
    const queued = await enqueueOfflineMutation(action, table, payload);
    await refreshPendingCount();
    setSyncStatus(navigator.onLine ? 'online' : 'offline');
    return queued;
  },

  async flushQueue(): Promise<{ synced: number; remaining: number }> {
    if (isServer || flushing || !navigator.onLine || !replayHandler) {
      return { synced: 0, remaining: pendingCount() };
    }
    const items = await listOfflineMutations();
    setPendingCount(items.length);
    if (items.length === 0) {
      setSyncStatus('online');
      return { synced: 0, remaining: 0 };
    }

    flushing = true;
    setSyncStatus('syncing');
    let synced = 0;

    try {
      for (const item of items) {
        if (!navigator.onLine) break;
        try {
          await replayHandler(item);
          await removeOfflineMutation(item.id);
          synced += 1;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal replay mutasi offline.';
          await updateOfflineMutationError(item, msg);
          if (isLikelyOfflineError(err)) break;
        }
      }

      const remaining = await countOfflineMutations();
      setPendingCount(remaining);
      setSyncStatus(navigator.onLine ? 'online' : 'offline');

      if (synced > 0) {
        if (onFlushCompleteCallback) {
          await onFlushCompleteCallback().catch(() => {});
        }
        showToast(`${synced} perubahan offline berhasil disinkronkan ke SQLite.`, 'success');
      }

      return { synced, remaining };
    } finally {
      flushing = false;
      if (syncStatus() === 'syncing') {
        setSyncStatus(navigator.onLine ? 'online' : 'offline');
      }
    }
  },
};

export const initSyncMonitor = () => {
  if (isServer || monitorInitialized) return;
  monitorInitialized = true;
  setSyncStatus(navigator.onLine ? 'online' : 'offline');
  void refreshPendingCount();

  window.addEventListener('online', () => {
    setSyncStatus('online');
    void syncService.flushQueue();
  });
  window.addEventListener('offline', () => {
    setSyncStatus('offline');
  });
};

export const useSyncStatus = () => syncStatus;
export const usePendingSyncCount = () => pendingCount;

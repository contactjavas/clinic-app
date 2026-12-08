export interface QueuedMutation {
  id: string;
  action: string;
  table: string;
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
  lastError?: string;
}

const DB_NAME = 'klinik_aisiyah_offline_v1';
const STORE_NAME = 'mutation_queue';
const DB_VERSION = 1;

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB.'));
  });
}

function runTx<T>(
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openQueueDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Transaksi IndexedDB gagal.'));
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      })
  );
}

export async function enqueueOfflineMutation(
  action: string,
  table: string,
  payload: Record<string, unknown>
): Promise<QueuedMutation> {
  const item: QueuedMutation = {
    id: `Q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    table,
    payload,
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  await runTx('readwrite', (store) => store.put(item));
  return item;
}

export async function listOfflineMutations(): Promise<QueuedMutation[]> {
  try {
    const items = await runTx<QueuedMutation[]>('readonly', (store) => store.getAll());
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function removeOfflineMutation(id: string): Promise<void> {
  await runTx('readwrite', (store) => store.delete(id));
}

export async function updateOfflineMutationError(
  item: QueuedMutation,
  errorMessage: string
): Promise<void> {
  const next: QueuedMutation = {
    ...item,
    retries: item.retries + 1,
    lastError: errorMessage,
  };
  await runTx('readwrite', (store) => store.put(next));
}

export async function countOfflineMutations(): Promise<number> {
  try {
    return await runTx<number>('readonly', (store) => store.count());
  } catch {
    return 0;
  }
}

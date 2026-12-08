import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';
import { announceQueue } from './announcementService';
import { sendPushNotification } from './notificationService';

export interface QueueCallItem {
  no: string;
  room: string;
  type: string;
  patient: string;
}

export interface QueueCallState {
  currentCall: QueueCallItem | null;
  isAnnouncing: boolean;
  isSpeaking: boolean;
}

const [liveClock, setLiveClock] = createSignal<string>('08:00:00');
const [queueCallState, setQueueCallState] = createSignal<QueueCallState>({
  currentCall: null,
  isAnnouncing: false,
  isSpeaking: false,
});

const [pharmacyAlertActive, setPharmacyAlertActive] = createSignal(false);
const [billingAlertActive, setBillingAlertActive] = createSignal(false);

let clockStarted = false;
let pharmacyTimer: ReturnType<typeof setTimeout> | null = null;
let billingTimer: ReturnType<typeof setTimeout> | null = null;

function activatePharmacyAlert() {
  setPharmacyAlertActive(true);
  sendPushNotification('Resep Baru Masuk', {
    body: 'Pasien baru telah selesai diperiksa dan memerlukan obat.',
    tag: 'new-order',
  });
  if (pharmacyTimer) clearTimeout(pharmacyTimer);
  pharmacyTimer = setTimeout(() => setPharmacyAlertActive(false), 6000);
}

function activateBillingAlert() {
  setBillingAlertActive(true);
  if (billingTimer) clearTimeout(billingTimer);
  billingTimer = setTimeout(() => setBillingAlertActive(false), 6000);
}

export const initStorageSyncClient = () => {
  if (isServer) return;

  if (!clockStarted) {
    clockStarted = true;
    const tick = () =>
      setLiveClock(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    tick();
    setInterval(tick, 1000);
  }

  window.addEventListener('storage', async (e: StorageEvent) => {
    if (e.key === 'aisiyah_call_event' && e.newValue) {
      try {
        const callData = JSON.parse(e.newValue) as QueueCallItem;
        await triggerQueueCall(callData, false);
      } catch (err) {
        console.error('Failed to parse call event', err);
      }
    }

    if (e.key === 'aisiyah_pharmacy_sync' && e.newValue) {
      activatePharmacyAlert();
    }

    if (e.key === 'aisiyah_billing_sync' && e.newValue) {
      activateBillingAlert();
    }
  });
};

export const notifyPharmacySync = (visitId: string) => {
  if (isServer) return;
  try {
    localStorage.setItem(
      'aisiyah_pharmacy_sync',
      JSON.stringify({ visitId, timestamp: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
  activatePharmacyAlert();
};

export const notifyBillingSync = (visitId: string) => {
  if (isServer) return;
  try {
    localStorage.setItem(
      'aisiyah_billing_sync',
      JSON.stringify({ visitId, timestamp: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
  activateBillingAlert();
};

export const triggerQueueCall = async (callData: QueueCallItem, broadcast = true) => {
  if (isServer) return;
  if (broadcast) {
    try {
      localStorage.setItem(
        'aisiyah_call_event',
        JSON.stringify({ ...callData, timestamp: Date.now() })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  setQueueCallState({
    currentCall: callData,
    isAnnouncing: true,
    isSpeaking: true,
  });

  await announceQueue(callData.no, callData.patient || 'PASIEN', callData.room);

  setQueueCallState((prev) => ({ ...prev, isSpeaking: false }));
  setTimeout(() => {
    setQueueCallState((prev) => ({ ...prev, isAnnouncing: false }));
  }, 8000);
};

export const dismissBillingAlert = () => {
  if (isServer) return;
  setBillingAlertActive(false);
};
export const dismissPharmacyAlert = () => {
  if (isServer) return;
  setPharmacyAlertActive(false);
};
export const useLiveClock = () => liveClock;
export const useQueueCallState = () => queueCallState;
export const usePharmacySyncAlert = () => pharmacyAlertActive;
export const useBillingSyncAlert = () => billingAlertActive;

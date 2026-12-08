import {
  createPatientFn,
  createReservationFn,
  logActionFn,
  sendChatMessageFn,
  updateVisitFn,
} from '../server/clinicFunctions';
import { createReferralFn } from '../server/opsFunctions';
import { appendTelemedicineNoteFn } from '../server/telemedicineFunctions';
import type { QueuedMutation } from './offlineQueueDb';

export async function replayClinicOfflineMutation(mutation: QueuedMutation): Promise<void> {
  const payload = mutation.payload;
  switch (mutation.action) {
    case 'CREATE_PATIENT':
      await createPatientFn(payload as Parameters<typeof createPatientFn>[0]);
      return;
    case 'UPDATE_VISIT': {
      const { visitId, patch } = payload as {
        visitId: string;
        patch: Parameters<typeof updateVisitFn>[1];
      };
      await updateVisitFn(visitId, patch);
      return;
    }
    case 'CREATE_RESERVATION':
      await createReservationFn(payload as Parameters<typeof createReservationFn>[0]);
      return;
    case 'CREATE_REFERRAL':
      await createReferralFn(payload as Parameters<typeof createReferralFn>[0]);
      return;
    case 'SEND_CHAT':
      await sendChatMessageFn(String(payload.text ?? ''));
      return;
    case 'LOG_ACTION':
      await logActionFn(payload as Parameters<typeof logActionFn>[0]);
      return;
    case 'APPEND_TELEMEDICINE_NOTE':
      await appendTelemedicineNoteFn(payload as Parameters<typeof appendTelemedicineNoteFn>[0]);
      return;
    default:
      return;
  }
}

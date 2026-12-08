import type { Setter } from 'solid-js';
import type { InitialAppData } from '../types';
import {
  deleteLabAttachmentFn,
  getLabAttachmentContentFn,
  uploadLabAttachmentFn,
} from '../server/labFunctions';
import { appendTelemedicineNoteFn } from '../server/telemedicineFunctions';
import { issueBpjsSepFn, registerBpjsQueueFn } from '../server/bpjsFunctions';
import { isLikelyOfflineError, syncService } from './syncService';
import type { ClinicStoreValue } from './clinicStoreTypes';

export function createPhase4StoreActions(setData: Setter<InitialAppData>) {
  const uploadLabAttachment: ClinicStoreValue['uploadLabAttachment'] = async (payload) => {
    const saved = await uploadLabAttachmentFn(payload);
    setData((prev) => ({ ...prev, labAttachments: [saved, ...prev.labAttachments] }));
    return saved;
  };

  const getLabAttachmentContent: ClinicStoreValue['getLabAttachmentContent'] = (attachmentId) =>
    getLabAttachmentContentFn(attachmentId);

  const deleteLabAttachment: ClinicStoreValue['deleteLabAttachment'] = async (attachmentId) => {
    await deleteLabAttachmentFn(attachmentId);
    setData((prev) => ({
      ...prev,
      labAttachments: prev.labAttachments.filter((a) => a.id !== attachmentId),
    }));
  };

  const appendTelemedicineNote: ClinicStoreValue['appendTelemedicineNote'] = async (payload) => {
    try {
      const result = await appendTelemedicineNoteFn(payload);
      setData((prev) => ({
        ...prev,
        visits: result.createdNewVisit
          ? [result.visit, ...prev.visits]
          : prev.visits.map((v) => (v.id === result.visit.id ? result.visit : v)),
      }));
      return result;
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('APPEND_TELEMEDICINE_NOTE', 'visits', payload);
        throw new Error('Koneksi offline. Catatan telemedicine masuk antrean IndexedDB.');
      }
      throw err;
    }
  };

  const registerBpjsQueue: ClinicStoreValue['registerBpjsQueue'] = async (payload) => {
    const result = await registerBpjsQueueFn(payload);
    setData((prev) => ({
      ...prev,
      patients: result.createdPatient ? [result.patient, ...prev.patients] : prev.patients,
      visits: [result.visit, ...prev.visits],
    }));
    return result;
  };

  const issueBpjsSep: ClinicStoreValue['issueBpjsSep'] = async (payload) => {
    const sep = await issueBpjsSepFn(payload);
    setData((prev) => ({ ...prev, bpjsSeps: [sep, ...prev.bpjsSeps] }));
    return sep;
  };

  return {
    uploadLabAttachment,
    getLabAttachmentContent,
    deleteLabAttachment,
    appendTelemedicineNote,
    registerBpjsQueue,
    issueBpjsSep,
  };
}

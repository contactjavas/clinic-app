import { createContext, createSignal, isHydrating, useContext, type ParentProps } from 'solid-js';
import { isServer } from '@solidjs/web';
import type { InitialAppData } from '../types';
import {
  createDoctorFn,
  createMedicineFn,
  createPatientFn,
  createReservationFn,
  getAuditLogsFn,
  getBootstrapData,
  logActionFn,
  sendChatMessageFn,
  toggleDoctorAvailabilityFn,
  updateVisitFn,
} from '../server/clinicFunctions';
import {
  completePharmacyDispensingFn,
  createReferralFn,
  processBatchPaymentFn,
  restockMedicineFn,
  updateMedicineFn,
  upsertInsuranceClaimFn,
} from '../server/opsFunctions';
import {
  isLikelyOfflineError,
  registerSyncReplayHandler,
  syncService,
} from './syncService';
import { replayClinicOfflineMutation } from './clinicStoreOfflineReplay';
import { createPhase4StoreActions } from './clinicStorePhase4';
import type { ClinicStoreValue } from './clinicStoreTypes';

export type { ClinicStoreValue };

const ClinicContext = createContext<ClinicStoreValue>();

export function ClinicProvider(props: ParentProps) {
  const [data, setData] = createSignal<InitialAppData>(
    () => {
      if (!isServer && isHydrating()) {
        return undefined as unknown as InitialAppData;
      }
      return getBootstrapData();
    },
    { deferStream: true }
  );

  const refreshAll = async () => {
    const fresh = await getBootstrapData();
    setData(fresh);
  };

  if (!isServer) {
    registerSyncReplayHandler(replayClinicOfflineMutation, refreshAll);
  }

  const refreshAuditLogs = async () => {
    const logs = await getAuditLogsFn();
    setData((prev) => ({ ...prev, auditLogs: logs }));
  };

  const createPatient: ClinicStoreValue['createPatient'] = async (payload) => {
    try {
      const result = await createPatientFn(payload);
      setData((prev) => ({
        ...prev,
        patients: [result.patient, ...prev.patients],
        visits: result.visit ? [result.visit, ...prev.visits] : prev.visits,
      }));
      return result.patient;
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('CREATE_PATIENT', 'patients', payload);
        throw new Error('Koneksi offline. Pendaftaran pasien masuk antrean sinkronisasi IndexedDB.');
      }
      throw err;
    }
  };

  const createDoctor: ClinicStoreValue['createDoctor'] = async (payload) => {
    const created = await createDoctorFn(payload);
    setData((prev) => ({ ...prev, doctors: [...prev.doctors, created] }));
    return created;
  };

  const toggleDoctorAvailability = async (id: string, isAvailable: boolean) => {
    const updated = await toggleDoctorAvailabilityFn(id, isAvailable);
    setData((prev) => ({ ...prev, doctors: prev.doctors.map((d) => (d.id === id ? updated : d)) }));
  };

  const createMedicine: ClinicStoreValue['createMedicine'] = async (payload) => {
    const created = await createMedicineFn(payload);
    setData((prev) => ({ ...prev, medicines: [...prev.medicines, created] }));
    return created;
  };

  const restockMedicine: ClinicStoreValue['restockMedicine'] = async (payload) => {
    const result = await restockMedicineFn(payload);
    setData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) => (m.id === result.medicine.id ? result.medicine : m)),
      pharmacyTransactions: [result.transaction, ...prev.pharmacyTransactions].slice(0, 200),
    }));
    return result;
  };

  const updateMedicine: ClinicStoreValue['updateMedicine'] = async (payload) => {
    const result = await updateMedicineFn(payload);
    setData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) => (m.id === result.medicine.id ? result.medicine : m)),
      pharmacyTransactions: result.transaction
        ? [result.transaction, ...prev.pharmacyTransactions].slice(0, 200)
        : prev.pharmacyTransactions,
    }));
    return result.medicine;
  };

  const completePharmacyDispensing: ClinicStoreValue['completePharmacyDispensing'] = async (
    visitId,
    patientName
  ) => {
    const result = await completePharmacyDispensingFn({ visitId, patientName });
    const medPatch = new Map(result.updatedMedicines.map((m) => [m.id, m]));
    setData((prev) => ({
      ...prev,
      visits: prev.visits.map((v) => (v.id === visitId ? result.visit : v)),
      medicines: prev.medicines.map((m) => medPatch.get(m.id) ?? m),
      pharmacyTransactions: [...result.transactions, ...prev.pharmacyTransactions].slice(0, 200),
    }));
    return result;
  };

  const updateVisit: ClinicStoreValue['updateVisit'] = async (visitId, patch) => {
    try {
      const updated = await updateVisitFn(visitId, patch);
      setData((prev) => ({ ...prev, visits: prev.visits.map((v) => (v.id === visitId ? updated : v)) }));
      return updated;
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('UPDATE_VISIT', 'visits', { visitId, patch });
        throw new Error('Koneksi offline. Pembaruan kunjungan masuk antrean sinkronisasi IndexedDB.');
      }
      throw err;
    }
  };

  const createReservation: ClinicStoreValue['createReservation'] = async (payload) => {
    try {
      const created = await createReservationFn(payload);
      setData((prev) => ({ ...prev, reservations: [created, ...prev.reservations] }));
      return created;
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('CREATE_RESERVATION', 'reservations', payload);
        throw new Error('Koneksi offline. Reservasi masuk antrean sinkronisasi IndexedDB.');
      }
      throw err;
    }
  };

  const createReferral: ClinicStoreValue['createReferral'] = async (payload) => {
    try {
      const created = await createReferralFn(payload);
      setData((prev) => ({ ...prev, referrals: [created, ...prev.referrals] }));
      return created;
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('CREATE_REFERRAL', 'referrals', payload);
        throw new Error('Koneksi offline. Rujukan masuk antrean sinkronisasi IndexedDB.');
      }
      throw err;
    }
  };

  const processBatchPayment: ClinicStoreValue['processBatchPayment'] = async (payload) => {
    const result = await processBatchPaymentFn(payload);
    const visitPatch = new Map(result.visits.map((v) => [v.id, v]));
    setData((prev) => ({
      ...prev,
      bills: [...result.bills, ...prev.bills],
      visits: prev.visits.map((v) => visitPatch.get(v.id) ?? v),
    }));
    return result;
  };

  const upsertInsuranceClaim: ClinicStoreValue['upsertInsuranceClaim'] = async (payload) => {
    const saved = await upsertInsuranceClaimFn(payload);
    setData((prev) => {
      const exists = prev.insuranceClaims.some((c) => c.visitId === saved.visitId);
      return {
        ...prev,
        insuranceClaims: exists
          ? prev.insuranceClaims.map((c) => (c.visitId === saved.visitId ? saved : c))
          : [saved, ...prev.insuranceClaims],
      };
    });
    return saved;
  };

  const phase4Actions = createPhase4StoreActions(setData);

  const logAction = async (action: string, resource: string, details: string) => {
    try {
      const entry = await logActionFn({ action, resource, details });
      setData((prev) => ({ ...prev, auditLogs: [entry, ...prev.auditLogs].slice(0, 100) }));
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('LOG_ACTION', 'audit_logs', { action, resource, details });
      }
    }
  };

  const sendChatMessage = async (text: string) => {
    try {
      const created = await sendChatMessageFn(text);
      setData((prev) => ({ ...prev, chatMessages: [...prev.chatMessages, created] }));
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await syncService.queueMutation('SEND_CHAT', 'chat_messages', { text });
        throw new Error('Koneksi offline. Pesan chat masuk antrean sinkronisasi.');
      }
      throw err;
    }
  };

  return (
    <ClinicContext
      value={{
        branches: () => data().branches,
        patients: () => data().patients,
        doctors: () => data().doctors,
        medicines: () => data().medicines,
        visits: () => data().visits,
        reservations: () => data().reservations,
        referrals: () => data().referrals,
        bills: () => data().bills,
        insuranceClaims: () => data().insuranceClaims,
        pharmacyTransactions: () => data().pharmacyTransactions,
        labAttachments: () => data().labAttachments,
        bpjsSeps: () => data().bpjsSeps,
        auditLogs: () => data().auditLogs,
        chatMessages: () => data().chatMessages,
        refreshAll,
        refreshAuditLogs,
        createPatient,
        createDoctor,
        toggleDoctorAvailability,
        createMedicine,
        restockMedicine,
        updateMedicine,
        completePharmacyDispensing,
        updateVisit,
        createReservation,
        createReferral,
        processBatchPayment,
        upsertInsuranceClaim,
        ...phase4Actions,
        logAction,
        sendChatMessage,
      }}
    >
      {props.children}
    </ClinicContext>
  );
}

export function useClinicStore(): ClinicStoreValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinicStore must be used inside ClinicProvider');
  return ctx;
}

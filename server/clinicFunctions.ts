'use server';

import { markSafeError } from '@solidjs/web';
import {
  TriagePriority,
  VisitStatus,
  type AuditEntryRecord,
  type ChatMessageRecord,
  type Doctor,
  type InitialAppData,
  type LabResults,
  type Medicine,
  type Patient,
  type Reservation,
  type Visit,
  type VitalSigns,
} from '../types';
import { requireSession } from './auth';
import {
  getInitialAppData,
  insertAuditLog,
  insertChatMessage,
  insertDoctorRecord,
  insertMedicineRecord,
  insertPatientRecord,
  insertReservationRecord,
  listAuditLogs,
  patchVisitRecord,
  updateDoctorAvailability,
} from './db';

import {
  sanitizeLabResults,
  sanitizeText,
  sanitizeVitals,
} from './clinicSanitizers';

const VALID_VISIT_STATUSES = new Set<string>(Object.values(VisitStatus));
const VALID_TRIAGE_PRIORITIES = new Set<string>(Object.values(TriagePriority));

export async function getBootstrapData(): Promise<InitialAppData> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  return getInitialAppData(session.role === 'ADMIN');
}

export async function getAuditLogsFn(): Promise<AuditEntryRecord[]> {
  requireSession(['ADMIN']);
  return listAuditLogs();
}

export async function createPatientFn(payload: {
  name: string;
  nik: string;
  dob: string;
  gender: 'L' | 'P';
  phone: string;
  bpjsNumber?: string;
  address?: string;
  vitals?: VitalSigns;
  complaint?: string;
  branchId?: string;
  doctorId?: string;
  createVisit?: boolean;
}): Promise<{ patient: Patient; visit: Visit | null }> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const name = sanitizeText(payload?.name, 120);
  const nik = sanitizeText(payload?.nik, 16);
  const dob = sanitizeText(payload?.dob, 20);
  const phone = sanitizeText(payload?.phone, 24);

  if (name.length < 3 || !/^\d{16}$/.test(nik) || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || phone.length < 6) {
    throw markSafeError(new Error('Data identitas pasien belum lengkap atau NIK tidak valid.'));
  }

  return insertPatientRecord({
    name,
    nik,
    dob,
    phone,
    gender: payload.gender === 'P' ? 'P' : 'L',
    bpjsNumber: sanitizeText(payload.bpjsNumber, 30) || undefined,
    address: sanitizeText(payload.address, 240) || 'Moyudan, Sleman',
    vitals: sanitizeVitals(payload.vitals),
    complaint: sanitizeText(payload.complaint, 500),
    branchId: sanitizeText(payload.branchId, 40) || undefined,
    doctorId: sanitizeText(payload.doctorId, 40) || undefined,
    createVisit: Boolean(payload.createVisit),
  });
}

export async function createDoctorFn(payload: {
  name: string;
  specialization: string;
  sip: string;
  email?: string;
  phone?: string;
}): Promise<Doctor> {
  requireSession(['ADMIN']);
  const name = sanitizeText(payload?.name, 120);
  const specialization = sanitizeText(payload?.specialization, 80);
  const sip = sanitizeText(payload?.sip, 60);
  const email = sanitizeText(payload?.email, 120);
  const phone = sanitizeText(payload?.phone, 24);

  if (!name || !specialization || !sip) {
    throw markSafeError(new Error('Nama dokter, spesialisasi, dan nomor SIP wajib diisi.'));
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw markSafeError(new Error('Format email dokter tidak valid.'));
  }
  return insertDoctorRecord({
    name,
    specialization,
    sip,
    email: email || undefined,
    phone: phone || undefined,
  });
}

export async function toggleDoctorAvailabilityFn(
  id: string,
  isAvailable: boolean
): Promise<Doctor> {
  requireSession(['ADMIN']);
  const cleanId = sanitizeText(id, 40);
  if (!cleanId) {
    throw markSafeError(new Error('ID dokter tidak valid.'));
  }
  const updated = updateDoctorAvailability(cleanId, Boolean(isAvailable));
  if (!updated) {
    throw markSafeError(new Error('Dokter tidak ditemukan.'));
  }
  return updated;
}

export async function createMedicineFn(payload: {
  name: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  minStock?: number;
  barcode?: string;
}): Promise<Medicine> {
  requireSession(['ADMIN', 'NURSE']);
  const name = sanitizeText(payload?.name, 120);
  const unit = sanitizeText(payload?.unit, 40);
  const barcode = sanitizeText(payload?.barcode, 64).replace(/[^a-zA-Z0-9-]/g, '');
  const price = Number(payload?.price);
  const stock = Number(payload?.stock);
  const minStock = payload?.minStock !== undefined ? Number(payload.minStock) : 20;

  if (
    !name ||
    !unit ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isFinite(stock) ||
    stock < 0 ||
    !Number.isFinite(minStock) ||
    minStock < 0
  ) {
    throw markSafeError(new Error('Data obat tidak valid.'));
  }

  return insertMedicineRecord({
    name,
    category: sanitizeText(payload.category, 60) || 'Umum',
    unit,
    price: Math.round(price),
    stock: Math.round(stock),
    minStock: Math.round(minStock),
    barcode: barcode || undefined,
  });
}

export async function updateVisitFn(
  visitId: string,
  patch: {
    status?: VisitStatus;
    triagePriority?: TriagePriority;
    symptoms?: string;
    diagnosis?: string;
    prescription?: string[];
    vitals?: VitalSigns;
    labResults?: LabResults;
    signature?: string;
  }
): Promise<Visit> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const cleanId = sanitizeText(visitId, 40);
  if (!cleanId || !patch || typeof patch !== 'object') {
    throw markSafeError(new Error('Permintaan pembaruan kunjungan tidak valid.'));
  }

  if (patch.status !== undefined && !VALID_VISIT_STATUSES.has(String(patch.status))) {
    throw markSafeError(new Error('Status kunjungan tidak valid.'));
  }
  if (
    patch.triagePriority !== undefined &&
    !VALID_TRIAGE_PRIORITIES.has(String(patch.triagePriority))
  ) {
    throw markSafeError(new Error('Prioritas triage tidak valid.'));
  }

  const prescription =
    patch.prescription !== undefined
      ? Array.isArray(patch.prescription)
        ? patch.prescription.slice(0, 50).map((item) => sanitizeText(item, 120)).filter(Boolean)
        : (() => {
            throw markSafeError(new Error('Format resep tidak valid.'));
          })()
      : undefined;

  const updated = patchVisitRecord(cleanId, {
    status: patch.status,
    triagePriority: patch.triagePriority,
    symptoms: patch.symptoms !== undefined ? sanitizeText(patch.symptoms, 1000) : undefined,
    diagnosis: patch.diagnosis !== undefined ? sanitizeText(patch.diagnosis, 500) : undefined,
    prescription,
    vitals: sanitizeVitals(patch.vitals),
    labResults: sanitizeLabResults(patch.labResults),
    signature: patch.signature !== undefined ? sanitizeText(patch.signature, 65000) : undefined,
  });

  if (!updated) {
    throw markSafeError(new Error('Data kunjungan tidak ditemukan.'));
  }
  return updated;
}

export async function createReservationFn(payload: {
  patientName: string;
  patientPhone: string;
  doctorId: string;
  date: string;
  timeSlot: string;
  type: 'OFFLINE' | 'TELEMEDICINE';
}): Promise<Reservation> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const patientName = sanitizeText(payload?.patientName, 120);
  const patientPhone = sanitizeText(payload?.patientPhone, 24);
  const date = sanitizeText(payload?.date, 20) || new Date().toISOString().slice(0, 10);
  const timeSlot = sanitizeText(payload?.timeSlot, 20) || '09:00';

  if (!patientName || !patientPhone || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw markSafeError(new Error('Nama pasien, nomor WhatsApp, dan tanggal wajib diisi dengan benar.'));
  }
  return insertReservationRecord({
    patientName,
    patientPhone,
    doctorId: sanitizeText(payload.doctorId, 40) || 'D001',
    date,
    timeSlot,
    type: payload.type === 'TELEMEDICINE' ? 'TELEMEDICINE' : 'OFFLINE',
  });
}

export async function logActionFn(payload: {
  action: string;
  resource: string;
  details: string;
}): Promise<AuditEntryRecord> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const action = sanitizeText(payload?.action, 60) || 'ACTION';
  const resource = sanitizeText(payload?.resource, 60) || 'SYSTEM';
  const details = sanitizeText(payload?.details, 500);
  return insertAuditLog({
    userId: session.id,
    userName: session.name,
    action,
    resource,
    details,
  });
}

export async function sendChatMessageFn(text: string): Promise<ChatMessageRecord> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const cleanText = sanitizeText(text, 600);
  if (!cleanText) {
    throw markSafeError(new Error('Pesan tidak boleh kosong.'));
  }
  return insertChatMessage(session.name, cleanText);
}

import 'server-only';
import crypto from 'node:crypto';
import type {
  LabResults,
  Patient,
  PaymentType,
  Reservation,
  TelemedicineNote,
  TriagePriority,
  Visit,
  VisitStatus,
  VitalSigns,
} from '../types.ts';
import { db, parseJson } from './dbSchema.ts';

function generateRecordId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function mapVisitRow(r: Record<string, unknown>): Visit {
  return {
    id: String(r.id),
    branchId: String(r.branch_id),
    patientId: String(r.patient_id),
    doctorId: String(r.doctor_id),
    queueNumber: String(r.queue_number),
    date: String(r.date),
    status: String(r.status) as VisitStatus,
    triagePriority: r.triage_priority ? (String(r.triage_priority) as TriagePriority) : undefined,
    paymentType: String(r.payment_type) as PaymentType,
    symptoms: r.symptoms ? String(r.symptoms) : undefined,
    diagnosis: r.diagnosis ? String(r.diagnosis) : undefined,
    prescription: parseJson<string[]>(r.prescription_json, []),
    vitals: parseJson<VitalSigns>(r.vitals_json, {}),
    labResults: parseJson<LabResults>(r.lab_results_json, {}),
    signature: r.signature ? String(r.signature) : undefined,
    telemedicineNotes: parseJson<TelemedicineNote[]>(r.telemedicine_notes_json, []),
  };
}

export function listPatients(): Patient[] {
  const rows = db.prepare('SELECT * FROM patients ORDER BY rowid DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    nik: String(r.nik),
    bpjsNumber: r.bpjs_number ? String(r.bpjs_number) : undefined,
    name: String(r.name),
    dob: String(r.dob),
    gender: (r.gender === 'P' ? 'P' : 'L') as 'L' | 'P',
    address: String(r.address),
    phone: String(r.phone),
    allergies: parseJson<string[]>(r.allergies_json, []),
  }));
}

export function insertPatientRecord(input: {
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
}): { patient: Patient; visit: Visit | null } {
  const patient: Patient = {
    id: generateRecordId('P'),
    nik: input.nik,
    bpjsNumber: input.bpjsNumber || undefined,
    name: input.name,
    dob: input.dob,
    gender: input.gender,
    address: input.address || 'Moyudan, Sleman',
    phone: input.phone,
    allergies: [],
  };

  db.prepare(
    'INSERT INTO patients (id, nik, bpjs_number, name, dob, gender, address, phone, allergies_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    patient.id,
    patient.nik,
    patient.bpjsNumber ?? null,
    patient.name,
    patient.dob,
    patient.gender,
    patient.address,
    patient.phone,
    JSON.stringify([])
  );

  const visit = input.createVisit
    ? createVisitRecord({
        patientId: patient.id,
        branchId: input.branchId,
        doctorId: input.doctorId,
        paymentType: (patient.bpjsNumber ? 'BPJS' : 'Umum') as PaymentType,
        symptoms: input.complaint || '',
        vitals: input.vitals || {},
      })
    : null;

  return { patient, visit };
}

export function listVisits(): Visit[] {
  const rows = db.prepare('SELECT * FROM visits ORDER BY rowid DESC').all() as Array<Record<string, unknown>>;
  return rows.map(mapVisitRow);
}

export function getVisitById(id: string): Visit | null {
  const row = db.prepare('SELECT * FROM visits WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapVisitRow(row) : null;
}

export function patchVisitRecord(
  id: string,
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
): Visit | null {
  const existing = getVisitById(id);
  if (!existing) return null;

  const updated: Visit = {
    ...existing,
    status: patch.status ?? existing.status,
    triagePriority: patch.triagePriority ?? existing.triagePriority,
    symptoms: patch.symptoms !== undefined ? patch.symptoms : existing.symptoms,
    diagnosis: patch.diagnosis !== undefined ? patch.diagnosis : existing.diagnosis,
    prescription: patch.prescription !== undefined ? patch.prescription : existing.prescription,
    vitals: patch.vitals !== undefined ? { ...(existing.vitals ?? {}), ...patch.vitals } : existing.vitals,
    labResults:
      patch.labResults !== undefined
        ? { ...(existing.labResults ?? {}), ...patch.labResults }
        : existing.labResults,
    signature: patch.signature !== undefined ? patch.signature : existing.signature,
  };

  db.prepare(
    `UPDATE visits
     SET status = ?, triage_priority = ?, symptoms = ?, diagnosis = ?,
         prescription_json = ?, vitals_json = ?, lab_results_json = ?, signature = ?
     WHERE id = ?`
  ).run(
    updated.status,
    updated.triagePriority ?? null,
    updated.symptoms ?? null,
    updated.diagnosis ?? null,
    JSON.stringify(updated.prescription ?? []),
    JSON.stringify(updated.vitals ?? {}),
    JSON.stringify(updated.labResults ?? {}),
    updated.signature ?? null,
    id
  );

  return updated;
}

export function createVisitRecord(input: {
  patientId: string;
  doctorId?: string;
  branchId?: string;
  paymentType?: PaymentType;
  symptoms?: string;
  vitals?: VitalSigns;
  status?: VisitStatus;
}): Visit {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM visits').get() as { count: number };
  const queueNumber = `A-${String(countRow.count + 1).padStart(2, '0')}`;
  const validBranch = input.branchId
    ? (db.prepare('SELECT id FROM branches WHERE id = ?').get(input.branchId) as { id?: string } | undefined)
    : undefined;
  const validDoctor = input.doctorId
    ? (db.prepare('SELECT id FROM doctors WHERE id = ?').get(input.doctorId) as { id?: string } | undefined)
    : undefined;

  const visit: Visit = {
    id: generateRecordId('V'),
    branchId: validBranch?.id ?? 'BR-01',
    patientId: input.patientId,
    doctorId: validDoctor?.id ?? 'D001',
    queueNumber,
    date: new Date().toISOString().slice(0, 10),
    status: (input.status ?? 'Menunggu') as VisitStatus,
    triagePriority: 'ROUTINE' as TriagePriority,
    paymentType: (input.paymentType ?? 'Umum') as PaymentType,
    symptoms: input.symptoms ?? '',
    diagnosis: '',
    prescription: [],
    vitals: input.vitals ?? {},
    labResults: {},
    telemedicineNotes: [],
  };

  db.prepare(
    `INSERT INTO visits (
      id, branch_id, patient_id, doctor_id, queue_number, date, status,
      triage_priority, payment_type, symptoms, diagnosis, prescription_json,
      vitals_json, lab_results_json, signature, telemedicine_notes_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    visit.id,
    visit.branchId,
    visit.patientId,
    visit.doctorId,
    visit.queueNumber,
    visit.date,
    visit.status,
    visit.triagePriority ?? null,
    visit.paymentType,
    visit.symptoms ?? '',
    '',
    JSON.stringify([]),
    JSON.stringify(visit.vitals ?? {}),
    JSON.stringify({}),
    null,
    JSON.stringify([])
  );
  return visit;
}

export function listReservations(): Reservation[] {
  const rows = db.prepare('SELECT * FROM reservations ORDER BY rowid DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    patientName: String(r.patient_name),
    patientPhone: String(r.patient_phone),
    type: (r.type === 'TELEMEDICINE' ? 'TELEMEDICINE' : 'OFFLINE') as 'TELEMEDICINE' | 'OFFLINE',
    doctorId: String(r.doctor_id),
    date: String(r.date),
    timeSlot: String(r.time_slot),
    status: (r.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING') as 'CONFIRMED' | 'PENDING',
  }));
}

export function insertReservationRecord(input: {
  patientName: string;
  patientPhone: string;
  doctorId: string;
  date: string;
  timeSlot: string;
  type: 'OFFLINE' | 'TELEMEDICINE';
}): Reservation {
  const res: Reservation = {
    id: generateRecordId('R'),
    patientName: input.patientName,
    patientPhone: input.patientPhone,
    doctorId: input.doctorId,
    date: input.date,
    timeSlot: input.timeSlot,
    type: input.type,
    status: 'CONFIRMED',
  };
  db.prepare(
    'INSERT INTO reservations (id, patient_name, patient_phone, type, doctor_id, date, time_slot, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(res.id, res.patientName, res.patientPhone, res.type, res.doctorId, res.date, res.timeSlot, res.status);
  return res;
}

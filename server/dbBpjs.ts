import 'server-only';
import crypto from 'node:crypto';
import type { BpjsSepRecord, Patient, PaymentType, Visit, VisitStatus } from '../types.ts';
import { db } from './dbSchema.ts';
import { createVisitRecord, insertPatientRecord } from './dbClinical.ts';
import { upsertInsuranceClaimRecord } from './dbBillingOps.ts';

function mapSepRow(r: Record<string, unknown>): BpjsSepRecord {
  return {
    id: String(r.id),
    sepNumber: String(r.sep_number),
    visitId: r.visit_id ? String(r.visit_id) : undefined,
    patientId: r.patient_id ? String(r.patient_id) : undefined,
    patientName: String(r.patient_name),
    bpjsNumber: String(r.bpjs_number),
    nik: r.nik ? String(r.nik) : undefined,
    poli: String(r.poli),
    diagnosis: String(r.diagnosis),
    mode: r.mode === 'LIVE' ? 'LIVE' : 'SANDBOX',
    createdAt: String(r.created_at),
  };
}

export function listBpjsSeps(): BpjsSepRecord[] {
  const rows = db
    .prepare('SELECT * FROM bpjs_seps ORDER BY rowid DESC LIMIT 200')
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapSepRow);
}

export function findPatientByNikOrBpjs(identifier: string): Patient | null {
  const clean = identifier.replace(/\D/g, '');
  if (!clean) return null;
  const row = db
    .prepare('SELECT * FROM patients WHERE nik = ? OR bpjs_number = ? LIMIT 1')
    .get(clean, clean) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    nik: String(row.nik),
    bpjsNumber: row.bpjs_number ? String(row.bpjs_number) : undefined,
    name: String(row.name),
    dob: String(row.dob),
    gender: row.gender === 'P' ? 'P' : 'L',
    address: String(row.address),
    phone: String(row.phone),
    allergies: [],
  };
}

export function registerBpjsQueueRecord(input: {
  name: string;
  bpjsNumber: string;
  nik?: string;
  doctorId?: string;
  branchId?: string;
  complaint?: string;
}): { patient: Patient; visit: Visit; createdPatient: boolean } {
  const existing =
    findPatientByNikOrBpjs(input.bpjsNumber) ??
    (input.nik ? findPatientByNikOrBpjs(input.nik) : null);

  if (existing) {
    const visit = createVisitRecord({
      patientId: existing.id,
      doctorId: input.doctorId,
      branchId: input.branchId,
      paymentType: 'BPJS' as PaymentType,
      status: 'Menunggu' as VisitStatus,
      symptoms: input.complaint || 'Pendaftaran Antrian BPJS V-Claim',
    });
    return { patient: existing, visit, createdPatient: false };
  }

  const normalizedNik =
    input.nik && /^\d{16}$/.test(input.nik)
      ? input.nik
      : `340401${String(Date.now()).slice(-10)}`;

  const created = insertPatientRecord({
    name: input.name,
    nik: normalizedNik,
    dob: '1990-01-01',
    gender: 'L',
    phone: '081200000000',
    bpjsNumber: input.bpjsNumber,
    address: 'Moyudan, Sleman',
    branchId: input.branchId,
    doctorId: input.doctorId,
    complaint: input.complaint || 'Pendaftaran Antrian BPJS V-Claim',
    createVisit: true,
  });

  if (!created.visit) {
    throw new Error('Gagal membuat antrian kunjungan BPJS.');
  }

  return { patient: created.patient, visit: created.visit, createdPatient: true };
}

export function insertBpjsSepRecord(input: {
  sepNumber: string;
  visitId?: string;
  patientId?: string;
  patientName: string;
  bpjsNumber: string;
  nik?: string;
  poli: string;
  diagnosis: string;
  mode: 'LIVE' | 'SANDBOX';
}): BpjsSepRecord {
  const record: BpjsSepRecord = {
    id: `SEP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    sepNumber: input.sepNumber,
    visitId: input.visitId,
    patientId: input.patientId,
    patientName: input.patientName,
    bpjsNumber: input.bpjsNumber,
    nik: input.nik,
    poli: input.poli,
    diagnosis: input.diagnosis,
    mode: input.mode,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO bpjs_seps (
      id, sep_number, visit_id, patient_id, patient_name, bpjs_number,
      nik, poli, diagnosis, mode, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.sepNumber,
    record.visitId ?? null,
    record.patientId ?? null,
    record.patientName,
    record.bpjsNumber,
    record.nik ?? null,
    record.poli,
    record.diagnosis,
    record.mode,
    record.createdAt
  );

  if (record.visitId) {
    upsertInsuranceClaimRecord({
      visitId: record.visitId,
      status: 'SUBMITTED',
      amount: 60000,
      notes: `SEP ${record.sepNumber} (${record.mode})`,
    });
  }

  return record;
}

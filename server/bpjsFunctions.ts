'use server';

import { markSafeError } from '@solidjs/web';
import type { BpjsSepRecord, Patient, Visit } from '../types';
import { requireSession } from './auth';
import {
  generateSepNumber,
  isBpjsLiveConfigured,
  lookupBpjsParticipant,
  type BpjsParticipantResult,
} from './bpjsAdapter';
import {
  insertBpjsSepRecord,
  listBpjsSeps,
  registerBpjsQueueRecord,
} from './dbBpjs';
import { insertAuditLog } from './dbComms';

function cleanDigits(value: unknown, maxLen = 20): string {
  return String(value ?? '').replace(/\D/g, '').slice(0, maxLen);
}

function cleanText(value: unknown, maxLen = 120): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export async function lookupBpjsParticipantFn(
  identifier: string
): Promise<BpjsParticipantResult> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const digits = cleanDigits(identifier, 20);
  if (digits.length < 13 || digits.length > 16) {
    throw markSafeError(
      new Error('Masukkan 13 digit Nomor Kartu BPJS atau 16 digit NIK yang valid.')
    );
  }
  return lookupBpjsParticipant(digits);
}

export async function verifyBiometricBpjsFn(payload: {
  method: 'FINGERPRINT' | 'FACEID';
  identifier?: string;
}): Promise<BpjsParticipantResult> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const method = payload?.method === 'FACEID' ? 'FACEID' : 'FINGERPRINT';
  const digits = cleanDigits(payload?.identifier, 20);
  const lookupId = digits.length >= 13 ? digits : '0001234567890';
  const result = await lookupBpjsParticipant(lookupId);

  insertAuditLog({
    userId: session.id,
    userName: session.name,
    action: 'BPJS_BIOMETRIC_VERIFY',
    resource: 'BPJS',
    details: `Verifikasi biometrik (${method}) untuk peserta ${result.name} (${result.insuranceNumber}) [${result.mode}]`,
  });

  return {
    ...result,
    notice:
      result.mode === 'SANDBOX'
        ? `Verifikasi ${method === 'FACEID' ? 'Face ID' : 'Biometrik'} diproses pada Mode Sandbox.`
        : result.notice,
  };
}

export async function registerBpjsQueueFn(payload: {
  name: string;
  bpjsNumber: string;
  nik?: string;
  doctorId?: string;
  branchId?: string;
  complaint?: string;
}): Promise<{ patient: Patient; visit: Visit; createdPatient: boolean }> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const name = cleanText(payload?.name, 120);
  const bpjsNumber = cleanDigits(payload?.bpjsNumber, 20);
  const nik = cleanDigits(payload?.nik, 16);

  if (!name || bpjsNumber.length < 13) {
    throw markSafeError(new Error('Data peserta BPJS belum valid untuk didaftarkan ke antrian.'));
  }

  const registered = registerBpjsQueueRecord({
    name,
    bpjsNumber,
    nik: nik || undefined,
    doctorId: cleanText(payload?.doctorId, 40) || undefined,
    branchId: cleanText(payload?.branchId, 40) || undefined,
    complaint: cleanText(payload?.complaint, 300) || undefined,
  });

  insertAuditLog({
    userId: session.id,
    userName: session.name,
    action: 'BPJS_REGISTER_QUEUE',
    resource: 'VISIT',
    details: `Mendaftarkan antrian BPJS ${registered.visit.queueNumber} untuk ${registered.patient.name} (${bpjsNumber})`,
  });

  return registered;
}

export async function issueBpjsSepFn(payload: {
  visitId?: string;
  patientId?: string;
  patientName: string;
  bpjsNumber: string;
  nik?: string;
  poli?: string;
  diagnosis?: string;
}): Promise<BpjsSepRecord> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const patientName = cleanText(payload?.patientName, 120);
  const bpjsNumber = cleanDigits(payload?.bpjsNumber, 20);
  const nik = cleanDigits(payload?.nik, 16);
  const poli = cleanText(payload?.poli, 80) || 'Poli Umum';
  const diagnosis = cleanText(payload?.diagnosis, 200) || 'Z00 - Pemeriksaan Umum FKTP';

  if (!patientName || bpjsNumber.length < 13) {
    throw markSafeError(new Error('Nama peserta dan nomor kartu BPJS wajib tersedia untuk menerbitkan SEP.'));
  }

  const mode: 'LIVE' | 'SANDBOX' = isBpjsLiveConfigured() ? 'LIVE' : 'SANDBOX';
  const sepNumber = generateSepNumber(mode);
  const sep = insertBpjsSepRecord({
    sepNumber,
    visitId: cleanText(payload?.visitId, 40) || undefined,
    patientId: cleanText(payload?.patientId, 40) || undefined,
    patientName,
    bpjsNumber,
    nik: nik || undefined,
    poli,
    diagnosis,
    mode,
  });

  insertAuditLog({
    userId: session.id,
    userName: session.name,
    action: 'BPJS_ISSUE_SEP',
    resource: 'BPJS_SEP',
    details: `Menerbitkan SEP ${sep.sepNumber} untuk ${sep.patientName} (${sep.mode})`,
  });

  return sep;
}

export async function listBpjsSepsFn(): Promise<BpjsSepRecord[]> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  return listBpjsSeps();
}

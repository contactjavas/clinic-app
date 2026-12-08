'use server';

import { markSafeError } from '@solidjs/web';
import type {
  Bill,
  ClaimStatus,
  InsuranceClaim,
  Medicine,
  PharmacyTransaction,
  ReferralLetter,
  Visit,
} from '../types';
import { requireSession } from './auth';
import {
  completePharmacyDispensingRecord,
  insertReferralRecord,
  processBillsBatchRecord,
  restockMedicineRecord,
  updateMedicineRecord,
  upsertInsuranceClaimRecord,
} from './db';

const VALID_CLAIM_STATUSES = new Set<string>(['PENDING', 'SUBMITTED', 'APPROVED']);
const VALID_PAYMENT_METHODS = new Set<string>(['CASH', 'TRANSFER', 'BPJS']);

function sanitizeText(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export async function createReferralFn(payload: {
  patientId?: string;
  patientName: string;
  nik: string;
  bpjsNumber?: string;
  doctorId?: string;
  doctorName: string;
  hospital: string;
  department: string;
  diagnosis: string;
  notes: string;
  date?: string;
}): Promise<ReferralLetter> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const patientName = sanitizeText(payload?.patientName, 120);
  const nik = sanitizeText(payload?.nik, 20);
  const hospital = sanitizeText(payload?.hospital, 140);
  const department = sanitizeText(payload?.department, 100);
  const diagnosis = sanitizeText(payload?.diagnosis, 300);
  const doctorName = sanitizeText(payload?.doctorName, 120) || 'dr. Ahmad Fauzi';

  if (!patientName || !nik || !hospital || !department || !diagnosis) {
    throw markSafeError(new Error('Data rujukan belum lengkap.'));
  }

  const rawDate = sanitizeText(payload?.date, 20);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10);

  return insertReferralRecord({
    patientId: sanitizeText(payload?.patientId, 40) || undefined,
    patientName,
    nik,
    bpjsNumber: sanitizeText(payload?.bpjsNumber, 30) || undefined,
    doctorId: sanitizeText(payload?.doctorId, 40) || undefined,
    doctorName,
    hospital,
    department,
    diagnosis,
    notes: sanitizeText(payload?.notes, 600),
    date,
  });
}

export async function processBatchPaymentFn(payload: {
  visitIds: string[];
  paymentMethod: 'CASH' | 'TRANSFER' | 'BPJS';
}): Promise<{ batchId: string; bills: Bill[]; visits: Visit[] }> {
  requireSession(['ADMIN']);
  if (!Array.isArray(payload?.visitIds) || payload.visitIds.length === 0) {
    throw markSafeError(new Error('Pilih minimal satu antrian untuk pembayaran.'));
  }
  const visitIds = Array.from(
    new Set(payload.visitIds.slice(0, 50).map((id) => sanitizeText(id, 40)).filter(Boolean))
  );
  if (visitIds.length === 0) {
    throw markSafeError(new Error('ID kunjungan tidak valid.'));
  }
  const paymentMethod = VALID_PAYMENT_METHODS.has(String(payload?.paymentMethod))
    ? payload.paymentMethod
    : 'CASH';

  try {
    return processBillsBatchRecord(visitIds, paymentMethod);
  } catch (err) {
    throw markSafeError(new Error(err instanceof Error ? err.message : 'Gagal memproses faktur pembayaran.'));
  }
}

export async function upsertInsuranceClaimFn(payload: {
  visitId: string;
  status: ClaimStatus;
  amount: number;
  notes?: string;
}): Promise<InsuranceClaim> {
  requireSession(['ADMIN']);
  const visitId = sanitizeText(payload?.visitId, 40);
  const status = String(payload?.status ?? '');
  const amount = Number(payload?.amount);

  if (!visitId || !VALID_CLAIM_STATUSES.has(status) || !Number.isFinite(amount) || amount < 0 || amount > 100_000_000) {
    throw markSafeError(new Error('Data klaim asuransi tidak valid.'));
  }

  return upsertInsuranceClaimRecord({
    visitId,
    status: status as ClaimStatus,
    amount: Math.round(amount),
    notes: sanitizeText(payload?.notes, 300) || undefined,
  });
}

export async function completePharmacyDispensingFn(payload: {
  visitId: string;
  patientName?: string;
}): Promise<{ visit: Visit; updatedMedicines: Medicine[]; transactions: PharmacyTransaction[] }> {
  requireSession(['ADMIN', 'NURSE']);
  const visitId = sanitizeText(payload?.visitId, 40);
  if (!visitId) {
    throw markSafeError(new Error('ID resep tidak valid.'));
  }
  try {
    return completePharmacyDispensingRecord(visitId, sanitizeText(payload?.patientName, 120) || undefined);
  } catch (err) {
    throw markSafeError(new Error(err instanceof Error ? err.message : 'Gagal menyelesaikan peracikan obat.'));
  }
}

export async function restockMedicineFn(payload: {
  medicineId: string;
  quantity: number;
  notes?: string;
}): Promise<{ medicine: Medicine; transaction: PharmacyTransaction }> {
  requireSession(['ADMIN', 'NURSE']);
  const medicineId = sanitizeText(payload?.medicineId, 40);
  const quantity = Math.round(Number(payload?.quantity));
  if (!medicineId || !Number.isFinite(quantity) || quantity < 1 || quantity > 100_000) {
    throw markSafeError(new Error('Jumlah penambahan stok harus antara 1 hingga 100.000.'));
  }
  try {
    return restockMedicineRecord(medicineId, quantity, sanitizeText(payload?.notes, 200) || undefined);
  } catch (err) {
    throw markSafeError(new Error(err instanceof Error ? err.message : 'Gagal menambah stok obat.'));
  }
}

export async function updateMedicineFn(payload: {
  medicineId: string;
  name?: string;
  category?: string;
  unit?: string;
  price?: number;
  stock?: number;
  minStock?: number;
  barcode?: string;
}): Promise<{ medicine: Medicine; transaction: PharmacyTransaction | null }> {
  requireSession(['ADMIN', 'NURSE']);
  const medicineId = sanitizeText(payload?.medicineId, 40);
  if (!medicineId) {
    throw markSafeError(new Error('ID obat tidak valid.'));
  }
  const price = payload.price !== undefined ? Math.round(Number(payload.price)) : undefined;
  const stock = payload.stock !== undefined ? Math.round(Number(payload.stock)) : undefined;
  const minStock = payload.minStock !== undefined ? Math.round(Number(payload.minStock)) : undefined;
  const barcode =
    payload.barcode !== undefined
      ? sanitizeText(payload.barcode, 64).replace(/[^a-zA-Z0-9-]/g, '')
      : undefined;

  if (
    (price !== undefined && (!Number.isFinite(price) || price < 0)) ||
    (stock !== undefined && (!Number.isFinite(stock) || stock < 0)) ||
    (minStock !== undefined && (!Number.isFinite(minStock) || minStock < 0))
  ) {
    throw markSafeError(new Error('Nilai harga atau stok obat tidak valid.'));
  }

  try {
    return updateMedicineRecord(medicineId, {
      name: payload.name !== undefined ? sanitizeText(payload.name, 120) || undefined : undefined,
      category: payload.category !== undefined ? sanitizeText(payload.category, 60) : undefined,
      unit: payload.unit !== undefined ? sanitizeText(payload.unit, 40) || undefined : undefined,
      price,
      stock,
      minStock,
      barcode,
    });
  } catch (err) {
    throw markSafeError(new Error(err instanceof Error ? err.message : 'Gagal memperbarui data obat.'));
  }
}

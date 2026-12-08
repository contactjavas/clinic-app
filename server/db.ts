import 'server-only';
import crypto from 'node:crypto';
import type {
  AuditEntryRecord,
  Branch,
  ChatMessageRecord,
  Doctor,
  InitialAppData,
  Medicine,
} from '../types.ts';
import { db } from './dbSchema.ts';
import {
  insertPatientRecord,
  insertReservationRecord,
  listPatients,
  listReservations,
  listVisits,
  patchVisitRecord,
} from './dbClinical.ts';
import {
  insertAuditLog,
  insertChatMessage,
  listAuditLogs,
  listChatMessages,
} from './dbComms.ts';
import {
  insertReferralRecord,
  listBills,
  listInsuranceClaims,
  listReferrals,
  processBillsBatchRecord,
  upsertInsuranceClaimRecord,
} from './dbBillingOps.ts';
import {
  completePharmacyDispensingRecord,
  listPharmacyTransactions,
  restockMedicineRecord,
  updateMedicineRecord,
} from './dbPharmacyOps.ts';
import { listLabAttachments } from './dbLabAttachments.ts';
import { listBpjsSeps } from './dbBpjs.ts';

export type { AuditEntryRecord, ChatMessageRecord, InitialAppData };
export {
  completePharmacyDispensingRecord,
  db,
  insertAuditLog,
  insertChatMessage,
  insertPatientRecord,
  insertReferralRecord,
  insertReservationRecord,
  listAuditLogs,
  listBills,
  listChatMessages,
  listInsuranceClaims,
  listPatients,
  listPharmacyTransactions,
  listReferrals,
  listReservations,
  listVisits,
  patchVisitRecord,
  processBillsBatchRecord,
  restockMedicineRecord,
  updateMedicineRecord,
  upsertInsuranceClaimRecord,
};

export function listBranches(): Branch[] {
  return db.prepare('SELECT id, name, code, address, phone FROM branches').all() as unknown as Branch[];
}

function mapDoctorRow(r: Record<string, unknown>): Doctor {
  return {
    id: String(r.id),
    name: String(r.name),
    specialization: String(r.specialization),
    sip: String(r.sip),
    email: r.email ? String(r.email) : undefined,
    phone: r.phone ? String(r.phone) : undefined,
    isAvailable: Boolean(r.is_available),
    avatar: r.avatar ? String(r.avatar) : undefined,
  };
}

export function listDoctors(): Doctor[] {
  const rows = db.prepare('SELECT * FROM doctors').all() as Array<Record<string, unknown>>;
  return rows.map(mapDoctorRow);
}

export function insertDoctorRecord(input: {
  name: string;
  specialization: string;
  sip: string;
  email?: string;
  phone?: string;
}): Doctor {
  const doctor: Doctor = {
    id: `D-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    name: input.name,
    specialization: input.specialization,
    sip: input.sip,
    email: input.email || undefined,
    phone: input.phone || undefined,
    isAvailable: true,
  };
  db.prepare(
    'INSERT INTO doctors (id, name, specialization, sip, email, phone, is_available, avatar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    doctor.id,
    doctor.name,
    doctor.specialization,
    doctor.sip,
    doctor.email ?? null,
    doctor.phone ?? null,
    1,
    null
  );
  return doctor;
}

export function updateDoctorAvailability(id: string, isAvailable: boolean): Doctor | null {
  const result = db
    .prepare('UPDATE doctors SET is_available = ? WHERE id = ?')
    .run(isAvailable ? 1 : 0, id);
  if (result.changes === 0) return null;
  const r = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return r ? mapDoctorRow(r) : null;
}

export function listMedicines(): Medicine[] {
  const rows = db.prepare('SELECT * FROM medicines').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    stock: Number(r.stock),
    unit: String(r.unit),
    price: Number(r.price),
    category: r.category ? String(r.category) : undefined,
    minStock: Number(r.min_stock ?? 20),
    barcode: r.barcode ? String(r.barcode) : undefined,
  }));
}

export function insertMedicineRecord(input: {
  name: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  minStock?: number;
  barcode?: string;
}): Medicine {
  const med: Medicine = {
    id: `M-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    name: input.name,
    category: input.category,
    unit: input.unit,
    price: input.price,
    stock: input.stock,
    minStock: input.minStock ?? 20,
    barcode: input.barcode || undefined,
  };
  db.prepare(
    'INSERT INTO medicines (id, name, stock, unit, price, category, min_stock, barcode) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    med.id,
    med.name,
    med.stock,
    med.unit,
    med.price,
    med.category ?? null,
    med.minStock ?? 20,
    med.barcode ?? null
  );
  return med;
}

export function getInitialAppData(includeAuditLogs = false): InitialAppData {
  return {
    branches: listBranches(),
    patients: listPatients(),
    doctors: listDoctors(),
    medicines: listMedicines(),
    visits: listVisits(),
    reservations: listReservations(),
    referrals: listReferrals(),
    bills: listBills(),
    insuranceClaims: listInsuranceClaims(),
    pharmacyTransactions: listPharmacyTransactions(),
    labAttachments: listLabAttachments(),
    bpjsSeps: listBpjsSeps(),
    auditLogs: includeAuditLogs ? listAuditLogs() : [],
    chatMessages: listChatMessages(),
  };
}

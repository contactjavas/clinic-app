import 'server-only';
import crypto from 'node:crypto';
import {
  PaymentType,
  VisitStatus,
  type Bill,
  type BillItem,
  type ClaimStatus,
  type InsuranceClaim,
  type ReferralLetter,
  type Visit,
} from '../types.ts';
import { db, parseJson } from './dbSchema.ts';
import { getVisitById, patchVisitRecord } from './dbClinical.ts';

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function listReferrals(): ReferralLetter[] {
  const rows = db
    .prepare('SELECT * FROM referrals ORDER BY rowid DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    patientId: r.patient_id ? String(r.patient_id) : undefined,
    patientName: String(r.patient_name),
    nik: String(r.nik),
    bpjsNumber: r.bpjs_number ? String(r.bpjs_number) : undefined,
    doctorId: r.doctor_id ? String(r.doctor_id) : undefined,
    doctorName: String(r.doctor_name),
    hospital: String(r.hospital),
    department: String(r.department),
    diagnosis: String(r.diagnosis),
    notes: String(r.notes),
    date: String(r.date),
  }));
}

export function insertReferralRecord(input: Omit<ReferralLetter, 'id'>): ReferralLetter {
  const letter: ReferralLetter = {
    id: genId('RJK'),
    ...input,
  };
  db.prepare(
    `INSERT INTO referrals (
      id, patient_id, patient_name, nik, bpjs_number, doctor_id, doctor_name,
      hospital, department, diagnosis, notes, date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    letter.id,
    letter.patientId ?? null,
    letter.patientName,
    letter.nik,
    letter.bpjsNumber ?? null,
    letter.doctorId ?? null,
    letter.doctorName,
    letter.hospital,
    letter.department,
    letter.diagnosis,
    letter.notes,
    letter.date
  );
  return letter;
}

export function listBills(): Bill[] {
  const rows = db
    .prepare('SELECT * FROM bills ORDER BY rowid DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    visitId: String(r.visit_id),
    batchId: r.batch_id ? String(r.batch_id) : undefined,
    items: parseJson<BillItem[]>(r.items_json, []),
    subtotal: Number(r.subtotal),
    tax: Number(r.tax),
    total: Number(r.total),
    isPaid: Boolean(r.is_paid),
    paymentMethod: r.payment_method ? String(r.payment_method) : undefined,
    createdAt: r.created_at ? String(r.created_at) : undefined,
  }));
}

export function processBillsBatchRecord(
  visitIds: string[],
  paymentMethod: string
): { batchId: string; bills: Bill[]; visits: Visit[] } {
  const batchId = `INV-BATCH-${Date.now().toString().slice(-8)}`;
  const now = new Date().toISOString();
  const medRows = db
    .prepare('SELECT id, name, price FROM medicines')
    .all() as Array<Record<string, unknown>>;
  const meds = medRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    price: Number(r.price),
  }));

  const createdBills: Bill[] = [];
  const updatedVisits: Visit[] = [];

  db.exec('BEGIN');
  try {
    for (const visitId of visitIds) {
      const visit = getVisitById(visitId);
      if (!visit) {
        throw new Error(`Kunjungan ${visitId} tidak ditemukan.`);
      }
      const isBpjs = visit.paymentType === PaymentType.BPJS;
      const adminFee = 10000;
      const consultFee = isBpjs ? 0 : 50000;
      const items: BillItem[] = [
        { description: 'Registrasi', quantity: 1, price: adminFee, total: adminFee },
      ];
      if (consultFee > 0) {
        items.push({ description: 'Konsultasi Dokter', quantity: 1, price: consultFee, total: consultFee });
      }
      for (const medRef of visit.prescription ?? []) {
        const med = meds.find(
          (m) => m.id === medRef || m.name.toLowerCase() === medRef.toLowerCase()
        );
        const price = med?.price ?? 0;
        items.push({
          description: med?.name ?? medRef,
          quantity: 1,
          price,
          total: price,
        });
      }

      const subtotal = items.reduce((acc, item) => acc + item.total, 0);
      const total = isBpjs ? 0 : subtotal;
      const bill: Bill = {
        id: genId('INV'),
        visitId: visit.id,
        batchId,
        items,
        subtotal,
        tax: 0,
        total,
        isPaid: true,
        paymentMethod,
        createdAt: now,
      };

      db.prepare(
        `INSERT INTO bills (
          id, visit_id, batch_id, items_json, subtotal, tax, total, is_paid, payment_method, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        bill.id,
        bill.visitId,
        bill.batchId ?? null,
        JSON.stringify(bill.items),
        bill.subtotal,
        bill.tax,
        bill.total,
        1,
        bill.paymentMethod ?? null,
        now
      );

      const updatedVisit = patchVisitRecord(visit.id, { status: VisitStatus.DONE });
      if (updatedVisit) updatedVisits.push(updatedVisit);
      createdBills.push(bill);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { batchId, bills: createdBills, visits: updatedVisits };
}

export function listInsuranceClaims(): InsuranceClaim[] {
  const rows = db
    .prepare('SELECT * FROM insurance_claims ORDER BY updated_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    visitId: String(r.visit_id),
    status: String(r.status) as ClaimStatus,
    amount: Number(r.amount),
    notes: r.notes ? String(r.notes) : undefined,
    updatedAt: String(r.updated_at),
  }));
}

export function upsertInsuranceClaimRecord(input: {
  visitId: string;
  status: ClaimStatus;
  amount: number;
  notes?: string;
}): InsuranceClaim {
  const existing = db
    .prepare('SELECT id FROM insurance_claims WHERE visit_id = ?')
    .get(input.visitId) as { id?: unknown } | undefined;
  const id = existing?.id ? String(existing.id) : `CLM-${input.visitId.toUpperCase()}`;
  const updatedAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO insurance_claims (id, visit_id, status, amount, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(visit_id) DO UPDATE SET
       status = excluded.status,
       amount = excluded.amount,
       notes = excluded.notes,
       updated_at = excluded.updated_at`
  ).run(id, input.visitId, input.status, input.amount, input.notes ?? null, updatedAt);

  return { id, visitId: input.visitId, status: input.status, amount: input.amount, notes: input.notes, updatedAt };
}

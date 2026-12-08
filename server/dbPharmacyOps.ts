import 'server-only';
import crypto from 'node:crypto';
import {
  VisitStatus,
  type Medicine,
  type PharmacyTransaction,
  type PharmacyTxType,
  type Visit,
} from '../types.ts';
import { db } from './dbSchema.ts';
import { getVisitById, patchVisitRecord } from './dbClinical.ts';

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function mapMedicineRow(r: Record<string, unknown>): Medicine {
  return {
    id: String(r.id),
    name: String(r.name),
    stock: Number(r.stock),
    unit: String(r.unit),
    price: Number(r.price),
    category: r.category ? String(r.category) : undefined,
    minStock: Number(r.min_stock ?? 20),
    barcode: r.barcode ? String(r.barcode) : undefined,
  };
}

function insertPharmacyTx(tx: PharmacyTransaction) {
  db.prepare(
    `INSERT INTO pharmacy_transactions (
      id, medicine_id, medicine_name, type, action, quantity, unit, visit_id, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    tx.id,
    tx.medicineId,
    tx.medicineName,
    tx.type,
    tx.action,
    tx.quantity,
    tx.unit,
    tx.visitId ?? null,
    tx.notes ?? null,
    tx.createdAt
  );
}

export function listPharmacyTransactions(): PharmacyTransaction[] {
  const rows = db
    .prepare('SELECT * FROM pharmacy_transactions ORDER BY rowid DESC LIMIT 200')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    medicineId: String(r.medicine_id),
    medicineName: String(r.medicine_name),
    type: String(r.type) as PharmacyTxType,
    action: String(r.action),
    quantity: Number(r.quantity),
    unit: String(r.unit),
    visitId: r.visit_id ? String(r.visit_id) : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    createdAt: String(r.created_at),
  }));
}

export function completePharmacyDispensingRecord(
  visitId: string,
  patientName?: string
): { visit: Visit; updatedMedicines: Medicine[]; transactions: PharmacyTransaction[] } {
  const visit = getVisitById(visitId);
  if (!visit) {
    throw new Error('Data kunjungan tidak ditemukan.');
  }
  if (visit.status !== VisitStatus.PHARMACY) {
    throw new Error('Resep ini tidak lagi berstatus antrian Farmasi.');
  }

  const medRows = db.prepare('SELECT * FROM medicines').all() as Array<Record<string, unknown>>;
  const meds = medRows.map(mapMedicineRow);
  const now = new Date().toISOString();
  const transactions: PharmacyTransaction[] = [];
  const updatedMap = new Map<string, Medicine>();

  db.exec('BEGIN');
  try {
    for (const ref of visit.prescription ?? []) {
      const med = meds.find(
        (m) => m.id === ref || m.name.toLowerCase() === ref.toLowerCase()
      );
      if (!med) continue;
      const currentMed = updatedMap.get(med.id) ?? med;
      const nextStock = Math.max(0, currentMed.stock - 1);
      db.prepare('UPDATE medicines SET stock = ? WHERE id = ?').run(nextStock, med.id);
      updatedMap.set(med.id, { ...currentMed, stock: nextStock });

      const tx: PharmacyTransaction = {
        id: genId('PTX'),
        medicineId: med.id,
        medicineName: med.name,
        type: 'OUT',
        action: 'Dispensing',
        quantity: 1,
        unit: med.unit,
        visitId: visit.id,
        notes: patientName ? `Resep ${patientName}` : `Resep ${visit.queueNumber}`,
        createdAt: now,
      };
      insertPharmacyTx(tx);
      transactions.push(tx);
    }

    const updatedVisit = patchVisitRecord(visit.id, { status: VisitStatus.BILLING });
    if (!updatedVisit) throw new Error('Gagal memperbarui status kunjungan.');

    db.exec('COMMIT');
    return {
      visit: updatedVisit,
      updatedMedicines: Array.from(updatedMap.values()),
      transactions,
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function restockMedicineRecord(
  medicineId: string,
  addQuantity: number,
  notes?: string
): { medicine: Medicine; transaction: PharmacyTransaction } {
  const row = db
    .prepare('SELECT * FROM medicines WHERE id = ?')
    .get(medicineId) as Record<string, unknown> | undefined;
  if (!row) throw new Error('Obat tidak ditemukan.');
  const med = mapMedicineRow(row);
  const nextStock = med.stock + addQuantity;
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE medicines SET stock = ? WHERE id = ?').run(nextStock, med.id);
    const tx: PharmacyTransaction = {
      id: genId('PTX'),
      medicineId: med.id,
      medicineName: med.name,
      type: 'IN',
      action: 'Restock',
      quantity: addQuantity,
      unit: med.unit,
      notes: notes || 'Penambahan stok inventori',
      createdAt: now,
    };
    insertPharmacyTx(tx);
    db.exec('COMMIT');
    return { medicine: { ...med, stock: nextStock }, transaction: tx };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function updateMedicineRecord(
  medicineId: string,
  patch: {
    name?: string;
    category?: string;
    unit?: string;
    price?: number;
    stock?: number;
    minStock?: number;
    barcode?: string;
  }
): { medicine: Medicine; transaction: PharmacyTransaction | null } {
  const row = db
    .prepare('SELECT * FROM medicines WHERE id = ?')
    .get(medicineId) as Record<string, unknown> | undefined;
  if (!row) throw new Error('Obat tidak ditemukan.');
  const prev = mapMedicineRow(row);
  const next: Medicine = {
    ...prev,
    name: patch.name ?? prev.name,
    category: patch.category !== undefined ? patch.category : prev.category,
    unit: patch.unit ?? prev.unit,
    price: patch.price !== undefined ? patch.price : prev.price,
    stock: patch.stock !== undefined ? patch.stock : prev.stock,
    minStock: patch.minStock !== undefined ? patch.minStock : prev.minStock,
    barcode: patch.barcode !== undefined ? patch.barcode || undefined : prev.barcode,
  };

  let tx: PharmacyTransaction | null = null;
  db.exec('BEGIN');
  try {
    db.prepare(
      'UPDATE medicines SET name = ?, category = ?, unit = ?, price = ?, stock = ?, min_stock = ?, barcode = ? WHERE id = ?'
    ).run(
      next.name,
      next.category ?? null,
      next.unit,
      next.price,
      next.stock,
      next.minStock ?? 20,
      next.barcode ?? null,
      next.id
    );

    const diff = next.stock - prev.stock;
    if (diff !== 0) {
      tx = {
        id: genId('PTX'),
        medicineId: next.id,
        medicineName: next.name,
        type: diff > 0 ? 'IN' : 'OUT',
        action: 'Penyesuaian Stok',
        quantity: Math.abs(diff),
        unit: next.unit,
        notes: `Penyesuaian manual (${prev.stock} -> ${next.stock})`,
        createdAt: new Date().toISOString(),
      };
      insertPharmacyTx(tx);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { medicine: next, transaction: tx };
}

import 'server-only';
import type { DatabaseSync } from 'node:sqlite';

export function ensureDoctorContactColumns(db: DatabaseSync) {
  const columns = db.prepare('PRAGMA table_info(doctors)').all() as Array<{ name?: unknown }>;
  const names = new Set(columns.map((c) => String(c.name ?? '')));
  if (!names.has('email')) {
    db.exec('ALTER TABLE doctors ADD COLUMN email TEXT');
  }
  if (!names.has('phone')) {
    db.exec('ALTER TABLE doctors ADD COLUMN phone TEXT');
  }

  const updateContact = db.prepare(
    'UPDATE doctors SET email = COALESCE(email, ?), phone = COALESCE(phone, ?) WHERE id = ?'
  );
  updateContact.run('ahmad.fauzi@aisiyahmoyudan.id', '081227100101', 'D001');
  updateContact.run('ratna.dewi@aisiyahmoyudan.id', '081227100102', 'D002');
  updateContact.run('hendra.kusuma@aisiyahmoyudan.id', '081227100103', 'D003');
}

export function ensureMedicineBarcodeColumn(db: DatabaseSync) {
  const columns = db.prepare('PRAGMA table_info(medicines)').all() as Array<{ name?: unknown }>;
  const names = new Set(columns.map((c) => String(c.name ?? '')));
  if (!names.has('barcode')) {
    db.exec('ALTER TABLE medicines ADD COLUMN barcode TEXT');
  }

  const updateBarcode = db.prepare('UPDATE medicines SET barcode = COALESCE(barcode, ?) WHERE id = ?');
  updateBarcode.run('8991002100011', 'M001');
  updateBarcode.run('8991002100028', 'M002');
  updateBarcode.run('8991002100035', 'M003');
  updateBarcode.run('8991002100042', 'M004');
  updateBarcode.run('8991002100059', 'M005');
  updateBarcode.run('8991002100066', 'M006');
}

export function ensureVisitTelemedicineColumn(db: DatabaseSync) {
  const columns = db.prepare('PRAGMA table_info(visits)').all() as Array<{ name?: unknown }>;
  const names = new Set(columns.map((c) => String(c.name ?? '')));
  if (!names.has('telemedicine_notes_json')) {
    db.exec('ALTER TABLE visits ADD COLUMN telemedicine_notes_json TEXT');
  }
}

export function seedOperationalTablesIfEmpty(db: DatabaseSync) {
  const refCount = db.prepare('SELECT COUNT(*) as count FROM referrals').get() as { count: number };
  if (refCount.count === 0) {
    db.prepare(
      `INSERT INTO referrals (
        id, patient_id, patient_name, nik, bpjs_number, doctor_id, doctor_name,
        hospital, department, diagnosis, notes, date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'RJK-2026-001',
      'P002',
      'Siti Aminah',
      '3404015408920002',
      '0009876543210',
      'D001',
      'dr. Ahmad Fauzi',
      'RS PKU Muhammadiyah Gamping',
      'Poli Penyakit Dalam',
      'Diabetes Mellitus Tipe 2 (E11)',
      'Evaluasi HbA1c dan komplikasi mikrovaskular.',
      '2025-02-11'
    );
  }

  const billCount = db.prepare('SELECT COUNT(*) as count FROM bills').get() as { count: number };
  if (billCount.count === 0) {
    const items = [
      { description: 'Registrasi', quantity: 1, price: 10000, total: 10000 },
      { description: 'Konsultasi Dokter', quantity: 1, price: 0, total: 0 },
      { description: 'Paracetamol 500mg', quantity: 1, price: 6000, total: 6000 },
      { description: 'OBH Itrasal Sirup', quantity: 1, price: 18500, total: 18500 },
    ];
    db.prepare(
      `INSERT INTO bills (
        id, visit_id, batch_id, items_json, subtotal, tax, total, is_paid, payment_method, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'INV-SEED-001',
      'V001',
      'INV-SEED-001',
      JSON.stringify(items),
      34500,
      0,
      0,
      1,
      'BPJS',
      '2025-02-10T09:15:00.000Z'
    );
  }

  const claimCount = db.prepare('SELECT COUNT(*) as count FROM insurance_claims').get() as { count: number };
  if (claimCount.count === 0) {
    const insertClaim = db.prepare(
      `INSERT INTO insurance_claims (id, visit_id, status, amount, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertClaim.run('CLM-V001', 'V001', 'APPROVED', 34500, 'Terverifikasi P-Care FKTP', '2025-02-10T10:00:00.000Z');
    insertClaim.run('CLM-V002', 'V002', 'SUBMITTED', 80000, 'Menunggu verifikasi klaim', '2025-02-11T11:30:00.000Z');
  }

  const txCount = db.prepare('SELECT COUNT(*) as count FROM pharmacy_transactions').get() as { count: number };
  if (txCount.count === 0) {
    const insertTx = db.prepare(
      `INSERT INTO pharmacy_transactions (
        id, medicine_id, medicine_name, type, action, quantity, unit, visit_id, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertTx.run('PTX-001', 'M001', 'Paracetamol 500mg', 'OUT', 'Dispensing', 1, 'Strip', 'V001', 'Resep Budi Santoso', '2025-02-10T09:05:00.000Z');
    insertTx.run('PTX-002', 'M003', 'OBH Itrasal Sirup', 'OUT', 'Dispensing', 1, 'Botol', 'V001', 'Resep Budi Santoso', '2025-02-10T09:05:00.000Z');
    insertTx.run('PTX-003', 'M002', 'Amoxicillin 500mg', 'IN', 'Restock', 30, 'Strip', null, 'Penerimaan stok supplier', '2025-02-11T08:00:00.000Z');
  }
}

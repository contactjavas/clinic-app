import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ensureDoctorContactColumns,
  ensureMedicineBarcodeColumn,
  ensureVisitTelemedicineColumn,
  seedOperationalTablesIfEmpty,
} from './dbSeedExtras.ts';

const dbFilePath = process.env.SQLITE_DB_PATH || './data/clinic.sqlite';
const resolvedDbPath = path.resolve(process.cwd(), dbFilePath);
fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });

export const db = new DatabaseSync(resolvedDbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    nik TEXT NOT NULL,
    bpjs_number TEXT,
    name TEXT NOT NULL,
    dob TEXT NOT NULL,
    gender TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    allergies_json TEXT
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    specialization TEXT NOT NULL,
    sip TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    avatar TEXT
  );

  CREATE TABLE IF NOT EXISTS medicines (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    unit TEXT NOT NULL,
    price INTEGER NOT NULL DEFAULT 0,
    category TEXT,
    min_stock INTEGER NOT NULL DEFAULT 20,
    barcode TEXT
  );

  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY,
    branch_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    doctor_id TEXT NOT NULL,
    queue_number TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    triage_priority TEXT,
    payment_type TEXT NOT NULL,
    symptoms TEXT,
    diagnosis TEXT,
    prescription_json TEXT,
    vitals_json TEXT,
    lab_results_json TEXT,
    signature TEXT,
    telemedicine_notes_json TEXT
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    type TEXT NOT NULL,
    doctor_id TEXT NOT NULL,
    date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    status TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS referrals (
    id TEXT PRIMARY KEY,
    patient_id TEXT,
    patient_name TEXT NOT NULL,
    nik TEXT NOT NULL,
    bpjs_number TEXT,
    doctor_id TEXT,
    doctor_name TEXT NOT NULL,
    hospital TEXT NOT NULL,
    department TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    notes TEXT NOT NULL,
    date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    id TEXT PRIMARY KEY,
    visit_id TEXT NOT NULL,
    batch_id TEXT,
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL DEFAULT 0,
    tax INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    is_paid INTEGER NOT NULL DEFAULT 1,
    payment_method TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS insurance_claims (
    id TEXT PRIMARY KEY,
    visit_id TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    amount INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pharmacy_transactions (
    id TEXT PRIMARY KEY,
    medicine_id TEXT NOT NULL,
    medicine_name TEXT NOT NULL,
    type TEXT NOT NULL,
    action TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit TEXT NOT NULL,
    visit_id TEXT,
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    sender TEXT NOT NULL,
    text TEXT NOT NULL,
    time TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_auth (
    id TEXT PRIMARY KEY,
    salt TEXT NOT NULL,
    hash TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lab_attachments (
    id TEXT PRIMARY KEY,
    visit_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    storage_name TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bpjs_seps (
    id TEXT PRIMARY KEY,
    sep_number TEXT NOT NULL UNIQUE,
    visit_id TEXT,
    patient_id TEXT,
    patient_name TEXT NOT NULL,
    bpjs_number TEXT NOT NULL,
    nik TEXT,
    poli TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    mode TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

export function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function seedDatabaseIfEmpty() {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM patients').get() as { count: number };
  if (countRow.count > 0) return;

  const insertBranch = db.prepare(
    'INSERT INTO branches (id, name, code, address, phone) VALUES (?, ?, ?, ?, ?)'
  );
  insertBranch.run('BR-01', 'Klinik Aisiyah Moyudan (Pusat)', 'MYD-01', 'Jl. Moyudan Km 2, Sleman', '0274-798101');
  insertBranch.run('BR-02', 'Klinik Aisiyah Godean', 'GDN-02', 'Jl. Godean Km 9, Sleman', '0274-798202');

  const insertPatient = db.prepare(
    'INSERT INTO patients (id, nik, bpjs_number, name, dob, gender, address, phone, allergies_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const seedPatients = [
    ['P001', '3404011205880001', '0001234567890', 'Budi Santoso', '1988-05-12', 'L', 'Sumberrahayu, Moyudan, Sleman', '081234567890', JSON.stringify(['Penisilin'])],
    ['P002', '3404015408920002', '0009876543210', 'Siti Aminah', '1992-08-14', 'P', 'Sumbersari, Moyudan, Sleman', '081345678901', JSON.stringify([])],
    ['P003', '3404012011750003', null, 'Andi Wijaya', '1975-11-20', 'L', 'Sumberarum, Moyudan, Sleman', '081567890123', JSON.stringify(['Debu'])],
    ['P004', '3404016503010004', '0001122334455', 'Rina Kartika', '2001-03-25', 'P', 'Sumberagung, Moyudan, Sleman', '081789012345', JSON.stringify([])],
    ['P005', '3404011009650005', '0005566778899', 'Slamet Rahardjo', '1965-09-10', 'L', 'Godean, Sleman', '081901234567', JSON.stringify(['Sulfa'])],
  ] as const;
  for (const row of seedPatients) insertPatient.run(...row);

  const insertDoctor = db.prepare(
    'INSERT INTO doctors (id, name, specialization, sip, email, phone, is_available, avatar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertDoctor.run('D001', 'dr. Ahmad Fauzi', 'Poli Umum', 'SIP/446/012/2023', 'ahmad.fauzi@aisiyahmoyudan.id', '081227100101', 1, null);
  insertDoctor.run('D002', 'drg. Ratna Dewi', 'Poli Gigi', 'SIP/446/045/2023', 'ratna.dewi@aisiyahmoyudan.id', '081227100102', 1, null);
  insertDoctor.run('D003', 'dr. Hendra Kusuma, Sp.A', 'Poli Anak', 'SIP/446/088/2023', 'hendra.kusuma@aisiyahmoyudan.id', '081227100103', 0, null);

  const insertMed = db.prepare(
    'INSERT INTO medicines (id, name, stock, unit, price, category, min_stock) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const seedMeds = [
    ['M001', 'Paracetamol 500mg', 180, 'Strip', 6000, 'Analgesik', 50],
    ['M002', 'Amoxicillin 500mg', 32, 'Strip', 14000, 'Antibiotik', 50],
    ['M003', 'OBH Itrasal Sirup', 18, 'Botol', 18500, 'Sirup', 30],
    ['M004', 'Amlodipine 5mg', 120, 'Strip', 12000, 'Antihipertensi', 40],
    ['M005', 'Vitamin C 500mg', 25, 'Strip', 8500, 'Vitamin', 40],
    ['M006', 'Metformin 500mg', 95, 'Strip', 11000, 'Antidiabetes', 30],
  ] as const;
  for (const row of seedMeds) insertMed.run(...row);

  const insertVisit = db.prepare(
    `INSERT INTO visits (
      id, branch_id, patient_id, doctor_id, queue_number, date, status,
      triage_priority, payment_type, symptoms, diagnosis, prescription_json,
      vitals_json, lab_results_json, signature
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const seedVisits = [
    ['V001', 'BR-01', 'P001', 'D001', 'A-01', '2025-02-10', 'Selesai', 'ROUTINE', 'BPJS', 'Demam dan batuk ringan', 'ISPA Ringan (J00)', JSON.stringify(['M001', 'M003']), JSON.stringify({ weight: 68, height: 170, temperature: 37.8, bloodPressure: '120/80', heartRate: 84, spo2: 98 }), JSON.stringify({ bloodSugar: 112, cholesterol: 185, uricAcid: 5.4, hemoglobin: 14.2 }), null],
    ['V002', 'BR-01', 'P002', 'D002', 'A-02', '2025-02-11', 'Pembayaran', 'ROUTINE', 'Umum', 'Nyeri geraham kanan bawah', 'Karies Gigi (K02)', JSON.stringify(['M001', 'M002']), JSON.stringify({ weight: 56, height: 160, temperature: 36.6, bloodPressure: '115/75', heartRate: 78, spo2: 99 }), JSON.stringify({ bloodSugar: 98, cholesterol: 170, uricAcid: 4.8, hemoglobin: 13.1 }), null],
    ['V003', 'BR-01', 'P003', 'D001', 'A-03', '2025-02-12', 'Farmasi', 'URGENT', 'Umum', 'Pusing dan tengkuk kaku', 'Hipertensi Esensial (I10)', JSON.stringify(['M004', 'M005']), JSON.stringify({ weight: 79, height: 169, temperature: 36.7, bloodPressure: '155/95', heartRate: 88, spo2: 97 }), JSON.stringify({ bloodSugar: 132, cholesterol: 224, uricAcid: 6.8, hemoglobin: 14.5 }), null],
    ['V004', 'BR-01', 'P004', 'D001', 'A-04', '2025-02-12', 'Menunggu', 'ROUTINE', 'BPJS', 'Pilek sejak 2 hari lalu', '', JSON.stringify([]), JSON.stringify({ weight: 52, height: 158, temperature: 37.1, bloodPressure: '110/70', heartRate: 80, spo2: 99 }), JSON.stringify({}), null],
    ['V005', 'BR-01', 'P005', 'D001', 'A-05', '2025-02-12', 'Pemeriksaan', 'URGENT', 'BPJS', 'Sering haus, lemas, dan kesemutan di kaki', 'Kontrol Diabetes Mellitus Tipe 2 (E11)', JSON.stringify(['M006']), JSON.stringify({ weight: 74, height: 166, temperature: 36.8, bloodPressure: '142/88', heartRate: 82, spo2: 98 }), JSON.stringify({ bloodSugar: 186, cholesterol: 215, uricAcid: 7.4, hemoglobin: 13.6 }), null],
  ] as const;
  for (const row of seedVisits) insertVisit.run(...row);

  const insertRes = db.prepare(
    'INSERT INTO reservations (id, patient_name, patient_phone, type, doctor_id, date, time_slot, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertRes.run('R001', 'Siti Aminah', '081345678901', 'OFFLINE', 'D001', '2025-02-14', '09:00', 'CONFIRMED');
  insertRes.run('R002', 'Rina Kartika', '081789012345', 'TELEMEDICINE', 'D002', '2025-02-14', '10:30', 'PENDING');

  const insertAudit = db.prepare(
    'INSERT INTO audit_logs (id, timestamp, user_id, user_name, action, resource, details) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertAudit.run('AUD-1', new Date().toISOString(), 'A001', 'Nurul Hikmah', 'SYSTEM_INIT', 'SQLITE', 'Basis data Klinik Aisiyah Moyudan berhasil diinisialisasi.');

  const insertChat = db.prepare(
    'INSERT INTO chat_messages (id, sender, text, time) VALUES (?, ?, ?, ?)'
  );
  insertChat.run('C1', 'dr. Ahmad Fauzi', 'Antrian Poli Umum nomor A-05 siap masuk ya.', '08:30');
  insertChat.run('C2', 'Farmasi', 'Siap Dok, stok Metformin dan Amlodipine aman.', '08:32');
}

seedDatabaseIfEmpty();
ensureDoctorContactColumns(db);
ensureMedicineBarcodeColumn(db);
ensureVisitTelemedicineColumn(db);
seedOperationalTablesIfEmpty(db);

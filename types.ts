export enum VisitStatus {
  WAITING = 'Menunggu',
  TRIAGE = 'Pemeriksaan Awal',
  CONSULTING = 'Pemeriksaan',
  PHARMACY = 'Farmasi',
  BILLING = 'Pembayaran',
  DONE = 'Selesai',
  CANCELLED = 'Dibalikkan',
}

export enum TriagePriority {
  RED = 'EMERGENCY',
  YELLOW = 'URGENT',
  GREEN = 'ROUTINE',
}

export enum PaymentType {
  BPJS = 'BPJS',
  UMUM = 'Umum',
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
}

export interface Patient {
  id: string;
  nik: string;
  bpjsNumber?: string;
  name: string;
  dob: string;
  gender: 'L' | 'P';
  address: string;
  phone: string;
  allergies?: string[];
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  sip: string;
  email?: string;
  phone?: string;
  isAvailable: boolean;
  avatar?: string;
}

export interface Medicine {
  id: string;
  name: string;
  stock: number;
  unit: string;
  price: number;
  category?: string;
  minStock?: number;
  barcode?: string;
}

export interface VitalSigns {
  height?: number;
  weight?: number;
  bloodPressure?: string;
  temperature?: number;
  heartRate?: number;
  spo2?: number;
  respiratoryRate?: number;
  gcs?: string;
  painScore?: number;
}

export interface LabResults {
  bloodSugar?: number;
  cholesterol?: number;
  uricAcid?: number;
  hemoglobin?: number;
}

export interface LabAttachment {
  id: string;
  visitId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedBy: string;
  createdAt: string;
}

export interface TelemedicineNote {
  id: string;
  time: string;
  date: string;
  author: string;
  text: string;
}

export interface BpjsSepRecord {
  id: string;
  sepNumber: string;
  visitId?: string;
  patientId?: string;
  patientName: string;
  bpjsNumber: string;
  nik?: string;
  poli: string;
  diagnosis: string;
  mode: 'LIVE' | 'SANDBOX';
  createdAt: string;
}

export interface Visit {
  id: string;
  branchId: string;
  patientId: string;
  doctorId: string;
  queueNumber: string;
  date: string;
  status: VisitStatus;
  triagePriority?: TriagePriority;
  paymentType: PaymentType;
  symptoms?: string;
  diagnosis?: string;
  prescription?: string[];
  vitals?: VitalSigns;
  labResults?: LabResults;
  signature?: string;
  telemedicineNotes?: TelemedicineNote[];
}

export interface Reservation {
  id: string;
  patientName: string;
  patientPhone: string;
  type: 'TELEMEDICINE' | 'OFFLINE';
  doctorId: string;
  date: string;
  timeSlot: string;
  status: 'CONFIRMED' | 'PENDING';
}

export interface BillItem {
  description: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Bill {
  id: string;
  visitId: string;
  batchId?: string;
  items: BillItem[];
  subtotal: number;
  tax: number;
  total: number;
  isPaid: boolean;
  paymentMethod?: string;
  createdAt?: string;
}

export interface ReferralLetter {
  id: string;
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
  date: string;
}

export type ClaimStatus = 'PENDING' | 'SUBMITTED' | 'APPROVED';

export interface InsuranceClaim {
  id: string;
  visitId: string;
  status: ClaimStatus;
  amount: number;
  notes?: string;
  updatedAt: string;
}

export type PharmacyTxType = 'IN' | 'OUT' | 'ADJUST';

export interface PharmacyTransaction {
  id: string;
  medicineId: string;
  medicineName: string;
  type: PharmacyTxType;
  action: string;
  quantity: number;
  unit: string;
  visitId?: string;
  notes?: string;
  createdAt: string;
}

export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export interface AuditEntryRecord {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  details: string;
}

export interface ChatMessageRecord {
  id: string;
  sender: string;
  text: string;
  time: string;
}

export interface InitialAppData {
  branches: Branch[];
  patients: Patient[];
  doctors: Doctor[];
  medicines: Medicine[];
  visits: Visit[];
  reservations: Reservation[];
  referrals: ReferralLetter[];
  bills: Bill[];
  insuranceClaims: InsuranceClaim[];
  pharmacyTransactions: PharmacyTransaction[];
  labAttachments: LabAttachment[];
  bpjsSeps: BpjsSepRecord[];
  auditLogs: AuditEntryRecord[];
  chatMessages: ChatMessageRecord[];
}


import type { Accessor } from 'solid-js';
import type {
  AuditEntryRecord,
  Bill,
  BpjsSepRecord,
  Branch,
  ChatMessageRecord,
  ClaimStatus,
  Doctor,
  InsuranceClaim,
  LabAttachment,
  LabResults,
  Medicine,
  Patient,
  PharmacyTransaction,
  ReferralLetter,
  Reservation,
  TelemedicineNote,
  TriagePriority,
  Visit,
  VisitStatus,
  VitalSigns,
} from '../types';

export interface ClinicStoreValue {
  branches: Accessor<Branch[]>;
  patients: Accessor<Patient[]>;
  doctors: Accessor<Doctor[]>;
  medicines: Accessor<Medicine[]>;
  visits: Accessor<Visit[]>;
  reservations: Accessor<Reservation[]>;
  referrals: Accessor<ReferralLetter[]>;
  bills: Accessor<Bill[]>;
  insuranceClaims: Accessor<InsuranceClaim[]>;
  pharmacyTransactions: Accessor<PharmacyTransaction[]>;
  labAttachments: Accessor<LabAttachment[]>;
  bpjsSeps: Accessor<BpjsSepRecord[]>;
  auditLogs: Accessor<AuditEntryRecord[]>;
  chatMessages: Accessor<ChatMessageRecord[]>;
  refreshAll: () => Promise<void>;
  refreshAuditLogs: () => Promise<void>;
  createPatient: (payload: {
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
  }) => Promise<Patient>;
  createDoctor: (payload: {
    name: string;
    specialization: string;
    sip: string;
    email?: string;
    phone?: string;
  }) => Promise<Doctor>;
  toggleDoctorAvailability: (id: string, isAvailable: boolean) => Promise<void>;
  createMedicine: (payload: {
    name: string;
    category: string;
    unit: string;
    price: number;
    stock: number;
    minStock?: number;
    barcode?: string;
  }) => Promise<Medicine>;
  restockMedicine: (payload: {
    medicineId: string;
    quantity: number;
    notes?: string;
  }) => Promise<{ medicine: Medicine; transaction: PharmacyTransaction }>;
  updateMedicine: (payload: {
    medicineId: string;
    name?: string;
    category?: string;
    unit?: string;
    price?: number;
    stock?: number;
    minStock?: number;
    barcode?: string;
  }) => Promise<Medicine>;
  completePharmacyDispensing: (
    visitId: string,
    patientName?: string
  ) => Promise<{ visit: Visit; updatedMedicines: Medicine[]; transactions: PharmacyTransaction[] }>;
  updateVisit: (
    visitId: string,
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
  ) => Promise<Visit>;
  createReservation: (payload: {
    patientName: string;
    patientPhone: string;
    doctorId: string;
    date: string;
    timeSlot: string;
    type: 'OFFLINE' | 'TELEMEDICINE';
  }) => Promise<Reservation>;
  createReferral: (payload: {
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
  }) => Promise<ReferralLetter>;
  processBatchPayment: (payload: {
    visitIds: string[];
    paymentMethod: 'CASH' | 'TRANSFER' | 'BPJS';
  }) => Promise<{ batchId: string; bills: Bill[]; visits: Visit[] }>;
  upsertInsuranceClaim: (payload: {
    visitId: string;
    status: ClaimStatus;
    amount: number;
    notes?: string;
  }) => Promise<InsuranceClaim>;
  uploadLabAttachment: (payload: {
    visitId: string;
    fileName: string;
    mimeType: string;
    base64Data: string;
  }) => Promise<LabAttachment>;
  getLabAttachmentContent: (
    attachmentId: string
  ) => Promise<{ attachment: LabAttachment; base64Data: string }>;
  deleteLabAttachment: (attachmentId: string) => Promise<void>;
  appendTelemedicineNote: (payload: {
    visitId?: string;
    patientId?: string;
    doctorId?: string;
    text: string;
  }) => Promise<{ visit: Visit; note: TelemedicineNote; createdNewVisit: boolean }>;
  registerBpjsQueue: (payload: {
    name: string;
    bpjsNumber: string;
    nik?: string;
    doctorId?: string;
    branchId?: string;
    complaint?: string;
  }) => Promise<{ patient: Patient; visit: Visit; createdPatient: boolean }>;
  issueBpjsSep: (payload: {
    visitId?: string;
    patientId?: string;
    patientName: string;
    bpjsNumber: string;
    nik?: string;
    poli?: string;
    diagnosis?: string;
  }) => Promise<BpjsSepRecord>;
  logAction: (action: string, resource: string, details: string) => Promise<void>;
  sendChatMessage: (text: string) => Promise<void>;
}

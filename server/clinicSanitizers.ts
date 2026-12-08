import 'server-only';
import { markSafeError } from '@solidjs/web';
import type { LabResults, VitalSigns } from '../types';

export function sanitizeText(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export function sanitizeOptionalNumber(
  value: unknown,
  min: number,
  max: number
): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw markSafeError(new Error('Nilai numerik medis berada di luar batas yang valid.'));
  }
  return num;
}

export function sanitizeVitals(raw: VitalSigns | undefined): VitalSigns | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    height: sanitizeOptionalNumber(raw.height, 20, 260),
    weight: sanitizeOptionalNumber(raw.weight, 1, 400),
    bloodPressure: raw.bloodPressure !== undefined ? sanitizeText(raw.bloodPressure, 20) : undefined,
    temperature: sanitizeOptionalNumber(raw.temperature, 30, 45),
    heartRate: sanitizeOptionalNumber(raw.heartRate, 20, 260),
    spo2: sanitizeOptionalNumber(raw.spo2, 40, 100),
    respiratoryRate: sanitizeOptionalNumber(raw.respiratoryRate, 4, 80),
    gcs: raw.gcs !== undefined ? sanitizeText(raw.gcs, 30) : undefined,
    painScore: sanitizeOptionalNumber(raw.painScore, 0, 10),
  };
}

export function sanitizeLabResults(raw: LabResults | undefined): LabResults | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    bloodSugar: sanitizeOptionalNumber(raw.bloodSugar, 10, 1500),
    cholesterol: sanitizeOptionalNumber(raw.cholesterol, 20, 1000),
    uricAcid: sanitizeOptionalNumber(raw.uricAcid, 0.5, 30),
    hemoglobin: sanitizeOptionalNumber(raw.hemoglobin, 2, 30),
  };
}

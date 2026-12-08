import 'server-only';
import crypto from 'node:crypto';
import type { TelemedicineNote, Visit, VisitStatus } from '../types.ts';
import { db } from './dbSchema.ts';
import { createVisitRecord, getVisitById } from './dbClinical.ts';

export function appendTelemedicineNoteRecord(input: {
  visitId?: string;
  patientId?: string;
  doctorId?: string;
  author: string;
  text: string;
}): { visit: Visit; note: TelemedicineNote; createdNewVisit: boolean } {
  let targetVisit = input.visitId ? getVisitById(input.visitId) : null;
  let createdNewVisit = false;

  if (!targetVisit) {
    if (!input.patientId) {
      throw new Error('Pilih kunjungan atau pasien terdaftar terlebih dahulu.');
    }
    targetVisit = createVisitRecord({
      patientId: input.patientId,
      doctorId: input.doctorId,
      status: 'Pemeriksaan' as VisitStatus,
      symptoms: '',
    });
    createdNewVisit = true;
  }

  const now = new Date();
  const note: TelemedicineNote = {
    id: `TN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    date: now.toISOString().slice(0, 10),
    author: input.author,
    text: input.text,
  };

  const nextNotes = [note, ...(targetVisit.telemedicineNotes ?? [])].slice(0, 100);
  const noteLine = `[Telemedicine ${note.time}] ${note.text}`;
  const nextSymptoms = targetVisit.symptoms
    ? `${targetVisit.symptoms}\n${noteLine}`
    : noteLine;

  db.prepare(
    'UPDATE visits SET telemedicine_notes_json = ?, symptoms = ? WHERE id = ?'
  ).run(JSON.stringify(nextNotes), nextSymptoms.slice(0, 2000), targetVisit.id);

  return {
    visit: {
      ...targetVisit,
      symptoms: nextSymptoms.slice(0, 2000),
      telemedicineNotes: nextNotes,
    },
    note,
    createdNewVisit,
  };
}

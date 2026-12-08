'use server';

import { markSafeError } from '@solidjs/web';
import type { TelemedicineNote, Visit } from '../types';
import { requireSession } from './auth';
import { appendTelemedicineNoteRecord } from './dbTelemedicine';
import { insertAuditLog } from './dbComms';
import {
  joinSignalingRoom,
  leaveSignalingRoom,
  pollSignalingRoom,
  pushSignalingMessage,
  type RoomPeer,
  type SignalingMessage,
  type SignalingPayloadType,
} from './telemedicineSignaling';

const VALID_SIGNAL_TYPES = new Set<SignalingPayloadType>(['offer', 'answer', 'ice-candidate', 'bye']);

function sanitizeRoomId(raw: unknown): string {
  const clean = String(raw ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  if (!clean) {
    throw markSafeError(new Error('ID ruang telemedicine tidak valid.'));
  }
  return clean;
}

export async function appendTelemedicineNoteFn(payload: {
  visitId?: string;
  patientId?: string;
  doctorId?: string;
  text: string;
}): Promise<{ visit: Visit; note: TelemedicineNote; createdNewVisit: boolean }> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const text = String(payload?.text ?? '').trim().slice(0, 600);
  if (!text) {
    throw markSafeError(new Error('Catatan medis tidak boleh kosong.'));
  }

  try {
    const result = appendTelemedicineNoteRecord({
      visitId: payload.visitId ? String(payload.visitId).trim().slice(0, 40) : undefined,
      patientId: payload.patientId ? String(payload.patientId).trim().slice(0, 40) : undefined,
      doctorId: payload.doctorId ? String(payload.doctorId).trim().slice(0, 40) : undefined,
      author: session.name,
      text,
    });
    insertAuditLog({
      userId: session.id,
      userName: session.name,
      action: 'TELEMEDICINE_NOTE',
      resource: 'VISIT',
      details: `Menambahkan catatan telemedicine pada kunjungan ${result.visit.id}: ${text.slice(0, 100)}`,
    });
    return result;
  } catch (err) {
    throw markSafeError(
      new Error(err instanceof Error ? err.message : 'Gagal menyimpan catatan telemedicine.')
    );
  }
}

export async function joinTelemedicineRoomFn(payload: {
  roomId: string;
  role: 'HOST' | 'GUEST';
}): Promise<{ peerId: string; peers: RoomPeer[] }> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const roomId = sanitizeRoomId(payload?.roomId);
  const role = payload?.role === 'GUEST' ? 'GUEST' : 'HOST';
  return joinSignalingRoom({
    roomId,
    name: session.name,
    role,
  });
}

export async function sendTelemedicineSignalFn(payload: {
  roomId: string;
  peerId: string;
  toPeerId?: string;
  type: SignalingPayloadType;
  data: unknown;
}): Promise<{ ok: boolean; id: string }> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const roomId = sanitizeRoomId(payload?.roomId);
  const fromPeerId = String(payload?.peerId ?? '').trim().slice(0, 40);
  if (!fromPeerId || !VALID_SIGNAL_TYPES.has(payload?.type)) {
    throw markSafeError(new Error('Payload signaling WebRTC tidak valid.'));
  }
  const msg = pushSignalingMessage({
    roomId,
    fromPeerId,
    fromName: session.name,
    toPeerId: payload.toPeerId ? String(payload.toPeerId).trim().slice(0, 40) : undefined,
    type: payload.type,
    payload: payload.data,
  });
  return { ok: true, id: msg.id };
}

export async function pollTelemedicineSignalsFn(payload: {
  roomId: string;
  peerId: string;
  sinceTimestamp: number;
}): Promise<{ peers: RoomPeer[]; messages: SignalingMessage[]; serverTime: number }> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const roomId = sanitizeRoomId(payload?.roomId);
  const peerId = String(payload?.peerId ?? '').trim().slice(0, 40);
  if (!peerId) {
    throw markSafeError(new Error('Peer ID tidak valid.'));
  }
  return pollSignalingRoom({
    roomId,
    peerId,
    sinceTimestamp: Number.isFinite(payload?.sinceTimestamp) ? payload.sinceTimestamp : 0,
  });
}

export async function leaveTelemedicineRoomFn(payload: {
  roomId: string;
  peerId: string;
}): Promise<{ ok: boolean }> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const roomId = sanitizeRoomId(payload?.roomId);
  const peerId = String(payload?.peerId ?? '').trim().slice(0, 40);
  if (peerId) {
    leaveSignalingRoom(roomId, peerId);
  }
  return { ok: true };
}

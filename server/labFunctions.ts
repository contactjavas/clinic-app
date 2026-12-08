'use server';

import { markSafeError } from '@solidjs/web';
import type { LabAttachment } from '../types';
import { requireSession } from './auth';
import {
  deleteLabAttachmentRecord,
  listLabAttachments,
  readLabAttachmentFile,
  saveLabAttachmentRecord,
} from './dbLabAttachments';
import { insertAuditLog } from './dbComms';

function sanitizeId(value: unknown, maxLen = 40): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export async function listLabAttachmentsFn(visitId: string): Promise<LabAttachment[]> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const cleanId = sanitizeId(visitId);
  if (!cleanId) return [];
  return listLabAttachments(cleanId);
}

export async function uploadLabAttachmentFn(payload: {
  visitId: string;
  fileName: string;
  mimeType: string;
  base64Data: string;
}): Promise<LabAttachment> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const visitId = sanitizeId(payload?.visitId);
  const fileName = sanitizeId(payload?.fileName, 140);
  const mimeType = sanitizeId(payload?.mimeType, 60).toLowerCase();

  if (!visitId || !fileName || !mimeType || !payload?.base64Data) {
    throw markSafeError(new Error('Data berkas lampiran tidak lengkap.'));
  }

  try {
    const saved = saveLabAttachmentRecord({
      visitId,
      fileName,
      mimeType,
      base64Data: payload.base64Data,
      uploadedBy: session.name,
    });
    insertAuditLog({
      userId: session.id,
      userName: session.name,
      action: 'UPLOAD_LAB_ATTACHMENT',
      resource: 'LAB_ATTACHMENT',
      details: `Mengunggah lampiran ${saved.fileName} untuk kunjungan ${visitId}`,
    });
    return saved;
  } catch (err) {
    throw markSafeError(
      new Error(err instanceof Error ? err.message : 'Gagal menyimpan lampiran lab.')
    );
  }
}

export async function getLabAttachmentContentFn(attachmentId: string): Promise<{
  attachment: LabAttachment;
  base64Data: string;
}> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const cleanId = sanitizeId(attachmentId);
  if (!cleanId) {
    throw markSafeError(new Error('ID lampiran tidak valid.'));
  }
  try {
    return readLabAttachmentFile(cleanId);
  } catch (err) {
    throw markSafeError(
      new Error(err instanceof Error ? err.message : 'Gagal membaca berkas lampiran.')
    );
  }
}

export async function deleteLabAttachmentFn(attachmentId: string): Promise<{ deleted: boolean }> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const cleanId = sanitizeId(attachmentId);
  if (!cleanId) {
    throw markSafeError(new Error('ID lampiran tidak valid.'));
  }
  const deleted = deleteLabAttachmentRecord(cleanId);
  if (!deleted) {
    throw markSafeError(new Error('Lampiran tidak ditemukan.'));
  }
  insertAuditLog({
    userId: session.id,
    userName: session.name,
    action: 'DELETE_LAB_ATTACHMENT',
    resource: 'LAB_ATTACHMENT',
    details: `Menghapus lampiran lab ${cleanId}`,
  });
  return { deleted: true };
}

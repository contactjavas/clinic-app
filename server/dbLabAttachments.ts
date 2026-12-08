import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { LabAttachment } from '../types.ts';
import { db } from './dbSchema.ts';

const MAX_LAB_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOAD_ROOT = path.resolve(process.cwd(), 'data', 'uploads', 'lab');
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

const ALLOWED_MIME_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

function sanitizeFileName(raw: string): string {
  const base = path.basename(String(raw ?? '').replace(/[\\/\0]/g, '_')).trim();
  const safe = base.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120);
  return safe || 'dokumen-lab.pdf';
}

function resolveConfinedPath(storageName: string): string {
  const safeName = path.basename(storageName);
  const resolved = path.resolve(UPLOAD_ROOT, safeName);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error('Lokasi berkas lampiran tidak valid.');
  }
  return resolved;
}

function verifyFileSignature(mimeType: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buf.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function mapAttachmentRow(r: Record<string, unknown>): LabAttachment {
  return {
    id: String(r.id),
    visitId: String(r.visit_id),
    fileName: String(r.file_name),
    mimeType: String(r.mime_type),
    fileSize: Number(r.file_size),
    uploadedBy: String(r.uploaded_by),
    createdAt: String(r.created_at),
  };
}

export function listLabAttachments(visitId?: string): LabAttachment[] {
  const rows = visitId
    ? (db
        .prepare('SELECT * FROM lab_attachments WHERE visit_id = ? ORDER BY rowid DESC')
        .all(visitId) as Array<Record<string, unknown>>)
    : (db
        .prepare('SELECT * FROM lab_attachments ORDER BY rowid DESC LIMIT 500')
        .all() as Array<Record<string, unknown>>);
  return rows.map(mapAttachmentRow);
}

export function saveLabAttachmentRecord(input: {
  visitId: string;
  fileName: string;
  mimeType: string;
  base64Data: string;
  uploadedBy: string;
}): LabAttachment {
  const visitExists = db
    .prepare('SELECT id FROM visits WHERE id = ?')
    .get(input.visitId) as { id?: string } | undefined;
  if (!visitExists?.id) {
    throw new Error('Data kunjungan tidak ditemukan.');
  }

  const ext = ALLOWED_MIME_EXT[input.mimeType];
  if (!ext) {
    throw new Error('Format berkas harus PDF, PNG, JPG, atau WEBP.');
  }

  const cleanBase64 = String(input.base64Data ?? '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64) {
    throw new Error('Isi berkas kosong.');
  }

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_LAB_FILE_BYTES) {
    throw new Error('Ukuran berkas harus antara 1 byte hingga 5 MB.');
  }

  if (!verifyFileSignature(input.mimeType, buffer)) {
    throw new Error('Isi berkas tidak sesuai dengan format PDF atau gambar yang dipilih.');
  }

  const id = `LAB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const storageName = `${id}${ext}`;
  const targetPath = resolveConfinedPath(storageName);
  fs.writeFileSync(targetPath, buffer);

  const record: LabAttachment = {
    id,
    visitId: input.visitId,
    fileName: sanitizeFileName(input.fileName),
    mimeType: input.mimeType,
    fileSize: buffer.length,
    uploadedBy: input.uploadedBy,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO lab_attachments (
      id, visit_id, file_name, mime_type, file_size, storage_name, uploaded_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.visitId,
    record.fileName,
    record.mimeType,
    record.fileSize,
    storageName,
    record.uploadedBy,
    record.createdAt
  );

  return record;
}

export function readLabAttachmentFile(attachmentId: string): {
  attachment: LabAttachment;
  base64Data: string;
} {
  const row = db
    .prepare('SELECT * FROM lab_attachments WHERE id = ?')
    .get(attachmentId) as Record<string, unknown> | undefined;
  if (!row) {
    throw new Error('Lampiran lab tidak ditemukan.');
  }

  const targetPath = resolveConfinedPath(String(row.storage_name));
  if (!fs.existsSync(targetPath)) {
    throw new Error('Berkas fisik lampiran tidak tersedia di server.');
  }

  const buffer = fs.readFileSync(targetPath);
  return {
    attachment: mapAttachmentRow(row),
    base64Data: buffer.toString('base64'),
  };
}

export function deleteLabAttachmentRecord(attachmentId: string): boolean {
  const row = db
    .prepare('SELECT storage_name FROM lab_attachments WHERE id = ?')
    .get(attachmentId) as { storage_name?: unknown } | undefined;
  if (!row) return false;

  db.prepare('DELETE FROM lab_attachments WHERE id = ?').run(attachmentId);
  try {
    const targetPath = resolveConfinedPath(String(row.storage_name ?? ''));
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch {
    // Metadata already removed; ignore missing physical file
  }
  return true;
}

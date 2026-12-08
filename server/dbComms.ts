import 'server-only';
import crypto from 'node:crypto';
import type { AuditEntryRecord, ChatMessageRecord } from '../types.ts';
import { db } from './dbSchema.ts';

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function listAuditLogs(): AuditEntryRecord[] {
  const rows = db
    .prepare('SELECT id, timestamp, user_id, user_name, action, resource, details FROM audit_logs ORDER BY rowid DESC LIMIT 100')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    timestamp: String(r.timestamp),
    userId: String(r.user_id),
    userName: String(r.user_name),
    action: String(r.action),
    resource: String(r.resource),
    details: String(r.details),
  }));
}

export function insertAuditLog(input: {
  userId: string;
  userName: string;
  action: string;
  resource: string;
  details: string;
}): AuditEntryRecord {
  const entry: AuditEntryRecord = {
    id: genId('AUD'),
    timestamp: new Date().toISOString(),
    userId: input.userId,
    userName: input.userName,
    action: input.action,
    resource: input.resource,
    details: input.details,
  };
  db.prepare(
    'INSERT INTO audit_logs (id, timestamp, user_id, user_name, action, resource, details) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(entry.id, entry.timestamp, entry.userId, entry.userName, entry.action, entry.resource, entry.details);
  return entry;
}

export function listChatMessages(): ChatMessageRecord[] {
  return db
    .prepare('SELECT id, sender, text, time FROM chat_messages ORDER BY rowid ASC LIMIT 100')
    .all() as unknown as ChatMessageRecord[];
}

export function insertChatMessage(sender: string, text: string): ChatMessageRecord {
  const msg: ChatMessageRecord = {
    id: genId('C'),
    sender,
    text,
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };
  db.prepare('INSERT INTO chat_messages (id, sender, text, time) VALUES (?, ?, ?, ?)').run(
    msg.id,
    msg.sender,
    msg.text,
    msg.time
  );
  return msg;
}

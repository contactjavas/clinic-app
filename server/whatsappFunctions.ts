'use server';

import { markSafeError } from '@solidjs/web';
import { requireSession } from './auth';
import { insertAuditLog } from './dbComms';
import {
  dispatchWhatsAppMessage,
  type WhatsAppSendResult,
} from './whatsappAdapter';

export async function sendWhatsAppMessageFn(payload: {
  phone: string;
  message: string;
  context?: string;
}): Promise<WhatsAppSendResult> {
  const session = requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  try {
    const result = await dispatchWhatsAppMessage(payload?.phone ?? '', payload?.message ?? '');
    const context = String(payload?.context ?? 'NOTIFIKASI').trim().slice(0, 60);
    insertAuditLog({
      userId: session.id,
      userName: session.name,
      action: 'WHATSAPP_SEND',
      resource: context || 'WHATSAPP',
      details: `[${result.mode}] Kirim WA ke ${result.recipient} (${result.messageId})`,
    });
    return result;
  } catch (err) {
    throw markSafeError(
      new Error(err instanceof Error ? err.message : 'Gagal mengirim pesan WhatsApp.')
    );
  }
}

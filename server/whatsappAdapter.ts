import 'server-only';
import crypto from 'node:crypto';

export interface WhatsAppSendResult {
  success: boolean;
  mode: 'LIVE' | 'SANDBOX';
  messageId: string;
  recipient: string;
  timestamp: string;
  notice?: string;
}

const ALLOWED_WA_HOSTS = new Set(['graph.facebook.com']);

function normalizeIndonesianPhone(raw: string): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function getWhatsAppConfig() {
  const apiUrl = (
    process.env.WHATSAPP_API_URL?.trim() || 'https://graph.facebook.com/v20.0'
  ).replace(/\/+$/, '');
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? '';
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() ?? '';

  let isSafeHost = false;
  try {
    const parsed = new URL(apiUrl);
    isSafeHost = parsed.protocol === 'https:' && ALLOWED_WA_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    isSafeHost = false;
  }

  return {
    apiUrl,
    phoneNumberId,
    accessToken,
    configured: Boolean(phoneNumberId && accessToken && isSafeHost),
  };
}

export async function dispatchWhatsAppMessage(
  rawPhone: string,
  message: string
): Promise<WhatsAppSendResult> {
  const recipient = normalizeIndonesianPhone(rawPhone);
  if (recipient.length < 10 || recipient.length > 15) {
    throw new Error('Nomor WhatsApp tujuan tidak valid.');
  }
  const bodyText = String(message ?? '').trim().slice(0, 2000);
  if (!bodyText) {
    throw new Error('Isi pesan WhatsApp tidak boleh kosong.');
  }

  const cfg = getWhatsAppConfig();
  const timestamp = new Date().toISOString();

  if (!cfg.configured) {
    return {
      success: true,
      mode: 'SANDBOX',
      messageId: `WA-SBX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      recipient,
      timestamp,
      notice:
        'Mode Sandbox WhatsApp: pesan dicatat di audit log server (atur WHATSAPP_PHONE_NUMBER_ID dan WHATSAPP_ACCESS_TOKEN untuk pengiriman live).',
    };
  }

  const endpoint = `${cfg.apiUrl}/${encodeURIComponent(cfg.phoneNumberId)}/messages`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: recipient,
      type: 'text',
      text: { body: bodyText },
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `WhatsApp Cloud API gagal (${response.status}): ${errText.slice(0, 120) || 'periksa kredensial'}`
    );
  }

  const data = (await response.json()) as {
    messages?: Array<{ id?: string }>;
  };

  return {
    success: true,
    mode: 'LIVE',
    messageId: data.messages?.[0]?.id || `WA-LIVE-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    recipient,
    timestamp,
  };
}

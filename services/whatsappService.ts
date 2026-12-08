import { sendWhatsAppMessageFn } from '../server/whatsappFunctions';
import type { WhatsAppSendResult } from '../server/whatsappAdapter';

export type { WhatsAppSendResult };

export const sendWhatsAppMessage = async (
  phone: string,
  message: string,
  context = 'REMINDER'
): Promise<WhatsAppSendResult> => {
  return sendWhatsAppMessageFn({ phone, message, context });
};

export const formatAppointmentReminder = (
  patientName: string,
  date: string,
  time: string,
  doctorName: string
) => {
  return `Halo ${patientName},\n\nIni adalah pengingat reservasi Anda di *Klinik Aisiyah Moyudan*.\n\nTanggal: ${date}\nJam: ${time} WIB\nDokter: ${doctorName}\n\nHarap datang 15 menit sebelum jadwal. Terima kasih.`;
};

export const formatDigitalInvoice = (
  patientName: string,
  invoiceId: string,
  items: Array<{ description?: string; name?: string; total: number }>,
  total: number
) => {
  const itemText = items
    .map((item) => `- ${item.description || item.name}: Rp ${item.total.toLocaleString('id-ID')}`)
    .join('\n');
  return `*BUKTI PEMBAYARAN DIGITAL*\n*Klinik Aisiyah Moyudan*\n\nKepada Yth: *${patientName}*\nNo. Faktur: ${invoiceId}\n\n*Rincian Layanan & Obat:*\n${itemText}\n\n*TOTAL LUNAS: Rp ${total.toLocaleString('id-ID')}*`;
};

export const sendDigitalInvoice = async (
  phone: string,
  patientName: string,
  invoiceId: string,
  items: Array<{ description?: string; name?: string; total: number }>,
  total: number
): Promise<WhatsAppSendResult> => {
  const message = formatDigitalInvoice(patientName, invoiceId, items, total);
  return sendWhatsAppMessage(phone, message, 'INVOICE');
};

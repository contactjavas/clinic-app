import 'server-only';
import crypto from 'node:crypto';
import { findPatientByNikOrBpjs } from './dbBpjs.ts';

export interface BpjsParticipantResult {
  name: string;
  status: 'AKTIF' | 'NONAKTIF';
  type: string;
  faskes: string;
  insuranceNumber: string;
  nik?: string;
  kelas: string;
  exp: string;
  mode: 'LIVE' | 'SANDBOX';
  patientId?: string;
  notice?: string;
}

const ALLOWED_BPJS_HOSTS = new Set([
  'apijkn.bpjs-kesehatan.go.id',
  'apijkn-dev.bpjs-kesehatan.go.id',
  'new-api.bpjs-kesehatan.go.id',
]);

function getBpjsConfig() {
  const consId = process.env.BPJS_CONS_ID?.trim() ?? '';
  const secretKey = process.env.BPJS_SECRET_KEY?.trim() ?? '';
  const userKey = process.env.BPJS_USER_KEY?.trim() ?? '';
  const baseUrl = (
    process.env.BPJS_BASE_URL?.trim() || 'https://apijkn.bpjs-kesehatan.go.id/vclaim-rest'
  ).replace(/\/+$/, '');

  let isSafeUrl = false;
  try {
    const parsed = new URL(baseUrl);
    isSafeUrl = parsed.protocol === 'https:' && ALLOWED_BPJS_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    isSafeUrl = false;
  }

  const configured = Boolean(consId && secretKey && userKey && isSafeUrl);
  return { consId, secretKey, userKey, baseUrl, configured };
}

function buildVclaimHeaders(consId: string, secretKey: string, userKey: string) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(`${consId}&${timestamp}`)
    .digest('base64');
  return {
    'X-cons-id': consId,
    'X-timestamp': timestamp,
    'X-signature': signature,
    user_key: userKey,
    Accept: 'application/json',
  };
}

function buildSandboxLookup(identifier: string): BpjsParticipantResult {
  const clean = identifier.replace(/\D/g, '');
  const matched = findPatientByNikOrBpjs(clean);

  if (matched) {
    const hasBpjs = Boolean(matched.bpjsNumber);
    return {
      name: matched.name.toUpperCase(),
      status: hasBpjs ? 'AKTIF' : 'NONAKTIF',
      type: hasBpjs ? 'PBI JK / PESERTA TERDAFTAR KLINIK' : 'PESERTA UMUM (BELUM TERDAFTAR JKN)',
      faskes: 'KLINIK AISIYAH MOYUDAN (0123B001)',
      insuranceNumber: matched.bpjsNumber || clean.slice(0, 13).padEnd(13, '0'),
      nik: matched.nik,
      kelas: hasBpjs ? 'KELAS 3' : '-',
      exp: '31-12-2026',
      mode: 'SANDBOX',
      patientId: matched.id,
      notice: 'Mode Sandbox: data dicocokkan dari database pasien lokal karena kredensial BPJS V-Claim belum dikonfigurasi.',
    };
  }

  const isNik = clean.length === 16;
  const cardNo = isNik ? `000${clean.slice(-10)}` : clean.slice(0, 13).padEnd(13, '0');
  return {
    name: `PESERTA JKN #${cardNo.slice(-4)}`,
    status: 'AKTIF',
    type: 'PEKERJA PENERIMA UPAH (SANDBOX)',
    faskes: 'KLINIK AISIYAH MOYUDAN (0123B001)',
    insuranceNumber: cardNo,
    nik: isNik ? clean : undefined,
    kelas: 'KELAS 2',
    exp: '31-12-2026',
    mode: 'SANDBOX',
    notice: 'Mode Sandbox aktif. Atur BPJS_CONS_ID, BPJS_SECRET_KEY, dan BPJS_USER_KEY di server untuk bridging V-Claim live.',
  };
}

export async function lookupBpjsParticipant(identifier: string): Promise<BpjsParticipantResult> {
  const clean = identifier.replace(/\D/g, '');
  const cfg = getBpjsConfig();

  if (!cfg.configured) {
    return buildSandboxLookup(clean);
  }

  const today = new Date().toISOString().slice(0, 10);
  const pathPart = clean.length === 16 ? `Peserta/nik/${clean}/tglSEP/${today}` : `Peserta/nokartu/${clean}/tglSEP/${today}`;
  const url = `${cfg.baseUrl}/${pathPart}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: buildVclaimHeaders(cfg.consId, cfg.secretKey, cfg.userKey),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`BPJS V-Claim HTTP ${response.status}`);
    }
    const json = (await response.json()) as {
      metaData?: { code?: string; message?: string };
      response?: {
        peserta?: {
          nama?: string;
          nik?: string;
          noKartu?: string;
          statusPeserta?: { keterangan?: string };
          jenisPeserta?: { keterangan?: string };
          hakKelas?: { keterangan?: string };
          provUmum?: { nmProvider?: string; kdProvider?: string };
        };
      };
    };

    const peserta = json.response?.peserta;
    if (!peserta) {
      return {
        ...buildSandboxLookup(clean),
        notice: `Respons V-Claim (${json.metaData?.message || 'terenkripsi/kosong'}), fallback ke data lokal.`,
      };
    }

    const statusStr = String(peserta.statusPeserta?.keterangan ?? '').toUpperCase();
    return {
      name: String(peserta.nama ?? 'PESERTA JKN').toUpperCase(),
      status: statusStr.includes('AKTIF') && !statusStr.includes('TIDAK') ? 'AKTIF' : 'NONAKTIF',
      type: String(peserta.jenisPeserta?.keterangan ?? 'JKN-KIS').toUpperCase(),
      faskes: peserta.provUmum?.nmProvider
        ? `${peserta.provUmum.nmProvider} (${peserta.provUmum.kdProvider ?? ''})`.trim()
        : 'KLINIK AISIYAH MOYUDAN (0123B001)',
      insuranceNumber: String(peserta.noKartu ?? clean),
      nik: peserta.nik ? String(peserta.nik) : undefined,
      kelas: String(peserta.hakKelas?.keterangan ?? 'KELAS 3').toUpperCase(),
      exp: '31-12-2026',
      mode: 'LIVE',
    };
  } catch {
    return {
      ...buildSandboxLookup(clean),
      notice: 'Koneksi ke server BPJS V-Claim gagal; menampilkan hasil fallback lokal.',
    };
  }
}

export function generateSepNumber(mode: 'LIVE' | 'SANDBOX'): string {
  const now = new Date();
  const ym = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rand = String(crypto.randomInt(100000, 999999));
  const prefix = mode === 'LIVE' ? '0123B001' : '0123S001';
  return `${prefix}${ym}V${rand}`;
}

export function isBpjsLiveConfigured(): boolean {
  return getBpjsConfig().configured;
}

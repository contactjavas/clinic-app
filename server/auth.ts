import 'server-only';
import crypto from 'node:crypto';
import {
  getRequestEvent,
  markSafeError,
  parseCookieHeader,
  serializeCookie,
} from '@solidjs/web';
import type { User, UserRole } from '../types.ts';
import { db } from './dbSchema.ts';

const AUTH_ROW_ID = 'staff_passcode';
const SESSION_COOKIE_NAME = 'clinic_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const SESSION_TTL_SEC = Math.floor(SESSION_TTL_MS / 1000);
const VALID_ROLES = new Set<UserRole>(['ADMIN', 'DOCTOR', 'NURSE']);

const FALLBACK_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : FALLBACK_SIGNING_SECRET;
}

export function buildStaffUser(role: UserRole): User {
  if (role === 'ADMIN') {
    return { id: 'A001', name: 'Nurul Hikmah', role: 'ADMIN' };
  }
  if (role === 'DOCTOR') {
    return { id: 'D001', name: 'dr. Ahmad Fauzi', role: 'DOCTOR' };
  }
  return { id: 'N001', name: 'Ns. Rini Wulandari', role: 'NURSE' };
}

export function normalizeRole(input: unknown): UserRole {
  if (input === 'ADMIN' || input === 'DOCTOR' || input === 'NURSE') {
    return input;
  }
  throw markSafeError(new Error('Role pengguna tidak valid.'));
}

function getEnvPasscode(): string | null {
  const raw = process.env.CLINIC_ADMIN_PASSCODE?.trim();
  return raw && raw.length > 0 ? raw : null;
}

function getStoredCredential(): { salt: string; hash: string } | null {
  const row = db
    .prepare('SELECT salt, hash FROM app_auth WHERE id = ?')
    .get(AUTH_ROW_ID) as { salt?: unknown; hash?: unknown } | undefined;
  if (!row || typeof row.salt !== 'string' || typeof row.hash !== 'string') {
    return null;
  }
  return { salt: row.salt, hash: row.hash };
}

export function isDevPasscodeBypassEnabled(): boolean {
  const isDevRuntime =
    Boolean(import.meta.env?.DEV) && process.env.NODE_ENV !== 'production';
  if (!isDevRuntime) {
    return false;
  }
  const flag = (process.env.DEV_SKIP_AUTH_PASSCODE ?? '').trim().toLowerCase();
  return flag === 'true' || flag === '1';
}

export function isStaffAuthConfigured(): boolean {
  return Boolean(getEnvPasscode() || getStoredCredential());
}

function hashPasscode(passcode: string, salt: string): Buffer {
  return crypto.scryptSync(passcode, salt, 64);
}

function timingSafeStringEquals(a: string, b: string): boolean {
  const aBuf = crypto.createHash('sha256').update(a).digest();
  const bBuf = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function claimInitialStaffPasscode(passcode: string): User {
  if (getEnvPasscode()) {
    throw markSafeError(new Error('Passcode klinik sudah dikonfigurasi melalui server.'));
  }

  const clean = String(passcode ?? '').trim();
  if (clean.length < 8 || clean.length > 128) {
    throw markSafeError(new Error('Passcode minimal 8 karakter dan maksimal 128 karakter.'));
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasscode(clean, salt).toString('hex');
  const result = db
    .prepare(
      'INSERT OR IGNORE INTO app_auth (id, salt, hash, updated_at) VALUES (?, ?, ?, ?)'
    )
    .run(AUTH_ROW_ID, salt, hash, new Date().toISOString());

  if (result.changes === 0) {
    throw markSafeError(new Error('Passcode klinik sudah pernah diatur. Silakan masuk.'));
  }

  return buildStaffUser('ADMIN');
}

export function verifyStaffPasscode(passcode: string, roleInput: unknown = 'ADMIN'): User {
  const role = normalizeRole(roleInput);
  if (isDevPasscodeBypassEnabled()) {
    return buildStaffUser(role);
  }

  const clean = String(passcode ?? '').trim();
  if (!clean) {
    throw markSafeError(new Error('Passcode wajib diisi.'));
  }

  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    if (!timingSafeStringEquals(clean, envPasscode)) {
      throw markSafeError(new Error('Passcode klinik tidak sesuai.'));
    }
    return buildStaffUser(role);
  }

  const stored = getStoredCredential();
  if (!stored) {
    throw markSafeError(new Error('Passcode klinik belum diatur. Silakan selesaikan pengaturan awal.'));
  }

  const expected = Buffer.from(stored.hash, 'hex');
  const actual = hashPasscode(clean, stored.salt);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    throw markSafeError(new Error('Passcode klinik tidak sesuai.'));
  }

  return buildStaffUser(role);
}

interface SessionPayload {
  sub: string;
  name: string;
  role: UserRole;
  exp: number;
}

export function issueSessionToken(user: User): string {
  const payload: SessionPayload = {
    sub: user.id,
    name: user.name,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): User | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.name !== 'string' ||
      typeof parsed.exp !== 'number' ||
      !VALID_ROLES.has(parsed.role as UserRole)
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return { id: parsed.sub, name: parsed.name, role: parsed.role as UserRole };
  } catch {
    return null;
  }
}

function isSecureRequest(request: Request | undefined): boolean {
  if (!request) return false;
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') return true;
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

function isSameOriginOrCustomHeader(request: Request): boolean {
  if (request.headers.get('x-requested-with') === 'SolidServerFunction') {
    return true;
  }
  const origin = request.headers.get('origin');
  const host = (
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host') ??
    ''
  )
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

export function buildSessionCookieHeader(token: string): string {
  const event = getRequestEvent();
  const secure = isSecureRequest(event?.request);
  return serializeCookie(SESSION_COOKIE_NAME, token, {
    path: '/',
    maxAge: SESSION_TTL_SEC,
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
  });
}

export function buildClearSessionCookieHeader(): string {
  const event = getRequestEvent();
  const secure = isSecureRequest(event?.request);
  return serializeCookie(SESSION_COOKIE_NAME, '', {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
  });
}

export function getSessionFromRequest(enforceCsrfOnCookie = true): User | null {
  const event = getRequestEvent();
  const request = event?.request;
  if (!request) return null;

  const authHeader = request.headers.get('authorization') ?? '';
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (bearerMatch) {
    return verifySessionToken(bearerMatch[1].trim());
  }

  const cookies = parseCookieHeader(request.headers.get('cookie'));
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (!cookieToken) return null;

  const method = request.method.toUpperCase();
  if (
    enforceCsrfOnCookie &&
    method !== 'GET' &&
    method !== 'HEAD' &&
    !isSameOriginOrCustomHeader(request)
  ) {
    return null;
  }

  return verifySessionToken(cookieToken);
}

export function requireSession(allowedRoles?: readonly UserRole[]): User {
  const user = getSessionFromRequest(true);
  if (!user) {
    throw markSafeError(
      new Error('Sesi petugas diperlukan atau telah berakhir. Silakan masuk terlebih dahulu.')
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw markSafeError(
      new Error(`Akses ditolak. Role ${user.role} tidak memiliki izin untuk tindakan ini.`)
    );
  }

  return user;
}

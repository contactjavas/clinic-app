'use server';

import { markSafeError, respond } from '@solidjs/web';
import type { User, UserRole } from '../types.ts';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  buildStaffUser,
  claimInitialStaffPasscode,
  getSessionFromRequest,
  isDevPasscodeBypassEnabled,
  isStaffAuthConfigured,
  issueSessionToken,
  normalizeRole,
  requireSession,
  verifyStaffPasscode,
} from './auth.ts';

export interface AuthSessionResponse {
  token: string;
  user: User;
}

export interface AuthStatusResponse {
  configured: boolean;
  devSkipPasscode: boolean;
  session: AuthSessionResponse | null;
}

function respondWithSession(user: User): AuthSessionResponse {
  const token = issueSessionToken(user);
  return respond(
    { token, user },
    {
      headers: {
        'Set-Cookie': buildSessionCookieHeader(token),
      },
    }
  );
}

export async function getAuthStatusFn(): Promise<AuthStatusResponse> {
  const existing = getSessionFromRequest(false);
  return {
    configured: isStaffAuthConfigured(),
    devSkipPasscode: isDevPasscodeBypassEnabled(),
    session: existing ? { user: existing, token: issueSessionToken(existing) } : null,
  };
}

export async function claimPasscodeFn(passcode: string): Promise<AuthSessionResponse> {
  const user = claimInitialStaffPasscode(passcode);
  return respondWithSession(user);
}

export async function loginStaffFn(
  passcode: string,
  role: UserRole = 'ADMIN'
): Promise<AuthSessionResponse> {
  const user = verifyStaffPasscode(passcode, role);
  return respondWithSession(user);
}

export async function switchRoleFn(
  role: UserRole,
  passcode?: string
): Promise<AuthSessionResponse> {
  const current = requireSession();
  const nextRole = normalizeRole(role);

  if (nextRole === current.role) {
    return respondWithSession(current);
  }

  if (isDevPasscodeBypassEnabled() || current.role === 'ADMIN') {
    const user = buildStaffUser(nextRole);
    return respondWithSession(user);
  }

  const cleanPasscode = String(passcode ?? '').trim();
  if (!cleanPasscode) {
    throw markSafeError(
      new Error('Passcode klinik diperlukan untuk mengganti role dari sesi non-Admin.')
    );
  }

  const verifiedUser = verifyStaffPasscode(cleanPasscode, nextRole);
  return respondWithSession(verifiedUser);
}

export async function logoutStaffFn(): Promise<{ ok: boolean }> {
  return respond(
    { ok: true },
    {
      headers: {
        'Set-Cookie': buildClearSessionCookieHeader(),
      },
    }
  );
}

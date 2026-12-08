import { createMemo, createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';
import type { User, UserRole } from '../types';
import {
  claimPasscodeFn,
  getAuthStatusFn,
  loginStaffFn,
  logoutStaffFn,
  switchRoleFn,
  type AuthSessionResponse,
} from '../server/authFunctions';

export type { User, UserRole };

const PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    '*',
    'financial-reports',
    'settings',
    'pharmacy',
    'cashier',
    'patients',
    'reservations',
    'doctors',
    'insurance-claims',
    'referrals',
  ],
  DOCTOR: ['dashboard', 'medical-records', 'patients', 'scheduler', 'telemedicine', 'doctors', 'referrals'],
  NURSE: ['dashboard', 'patients', 'reservations', 'pharmacy', 'medical-records', 'referrals'],
};

const DEFAULT_GUEST_USER: User = {
  id: 'GUEST',
  name: 'Petugas Klinik',
  role: 'NURSE',
};

let memoryBearerToken: string | null = null;
const [sessionUser, setSessionUser] = createSignal<User | null>(null);
const [sessionRestored, setSessionRestored] = createSignal(false);

const currentRole = createMemo<UserRole>(() => sessionUser()?.role ?? 'NURSE');
const isAuthenticated = createMemo<boolean>(() => Boolean(sessionUser()));

export const getSessionToken = (): string | null => (isServer ? null : memoryBearerToken);
export const useSessionUser = () => sessionUser;
export const useIsAuthenticated = () => isAuthenticated;
export const useCurrentRole = () => currentRole;
export const useSessionRestored = () => sessionRestored;
export const getCurrentRole = (): UserRole => currentRole();
export const getCurrentUser = (): User => sessionUser() ?? DEFAULT_GUEST_USER;

export const hasPermission = (role: UserRole, resource: string): boolean => {
  const perms = PERMISSIONS[role];
  return perms.includes('*') || perms.includes(resource);
};

export const hydrateSessionFromServer = (session: AuthSessionResponse | null) => {
  if (isServer) return;
  if (session) {
    memoryBearerToken = session.token;
    setSessionUser(session.user);
  }
  setSessionRestored(true);
};

export const restoreSessionFromCookie = async (): Promise<User | null> => {
  if (isServer) return null;
  try {
    const status = await getAuthStatusFn();
    hydrateSessionFromServer(status.session);
    return status.session?.user ?? null;
  } catch {
    setSessionRestored(true);
    return null;
  }
};

export const claimInitialPasscode = async (passcode: string): Promise<User> => {
  if (isServer) throw new Error('Autentikasi hanya dapat dijalankan dari browser.');
  const res = await claimPasscodeFn(passcode);
  memoryBearerToken = res.token;
  setSessionUser(res.user);
  setSessionRestored(true);
  return res.user;
};

export const loginWithPasscode = async (
  passcode: string,
  role: UserRole = 'ADMIN'
): Promise<User> => {
  if (isServer) throw new Error('Autentikasi hanya dapat dijalankan dari browser.');
  const res = await loginStaffFn(passcode, role);
  memoryBearerToken = res.token;
  setSessionUser(res.user);
  setSessionRestored(true);
  return res.user;
};

export const switchRole = async (role: UserRole, passcode?: string): Promise<User> => {
  if (isServer) throw new Error('Perubahan role hanya dapat dijalankan dari browser.');
  const res = await switchRoleFn(role, passcode);
  memoryBearerToken = res.token;
  setSessionUser(res.user);
  return res.user;
};

export const logoutStaff = () => {
  if (isServer) return;
  memoryBearerToken = null;
  setSessionUser(null);
  void logoutStaffFn().catch(() => {});
};

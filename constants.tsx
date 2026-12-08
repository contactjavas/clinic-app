import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarCheck,
  Calendar,
  Video,
  UserCog,
  FileText,
  Pill,
  Wallet,
  BarChart3,
  ShieldCheck,
  FileCheck2,
  Send,
  Monitor,
  History,
  Settings,
  type IconNode,
} from 'lucide';
import type { TranslationKey } from './services/i18nService';

export const COLORS = {
  primary: '#059669',
  secondary: '#0d9488',
  accent: '#f59e0b',
};

export interface NavItem {
  name: string;
  labelKey: TranslationKey;
  path: string;
  icon: IconNode;
  resource?: string;
}

export const NAVIGATION: NavItem[] = [
  { name: 'Dashboard', labelKey: 'nav_dashboard', path: '/', icon: LayoutDashboard, resource: 'dashboard' },
  { name: 'Pasien', labelKey: 'nav_patients', path: '/patients', icon: Users, resource: 'patients' },
  { name: 'Triage Perawat', labelKey: 'nav_triage', path: '/triage', icon: Stethoscope, resource: 'patients' },
  { name: 'Rekam Medis', labelKey: 'nav_medical_records', path: '/medical-records', icon: FileText, resource: 'medical-records' },
  { name: 'Farmasi', labelKey: 'nav_pharmacy', path: '/pharmacy', icon: Pill, resource: 'pharmacy' },
  { name: 'Kasir & Billing', labelKey: 'nav_cashier', path: '/cashier', icon: Wallet, resource: 'cashier' },
  { name: 'Reservasi', labelKey: 'nav_reservations', path: '/reservations', icon: CalendarCheck, resource: 'reservations' },
  { name: 'Jadwal Dokter', labelKey: 'nav_scheduler', path: '/scheduler', icon: Calendar, resource: 'scheduler' },
  { name: 'Telemedicine', labelKey: 'nav_telemedicine', path: '/telemedicine', icon: Video, resource: 'telemedicine' },
  { name: 'Tenaga Medis', labelKey: 'nav_doctors', path: '/doctors', icon: UserCog, resource: 'doctors' },
  { name: 'Rujukan RS', labelKey: 'nav_referrals', path: '/referrals', icon: Send, resource: 'referrals' },
  { name: 'BPJS Bridging', labelKey: 'nav_bpjs', path: '/bpjs', icon: ShieldCheck, resource: 'patients' },
  { name: 'Klaim Asuransi', labelKey: 'nav_claims', path: '/insurance-claims', icon: FileCheck2, resource: 'financial-reports' },
  { name: 'Laporan Keuangan', labelKey: 'nav_financial', path: '/financial-reports', icon: BarChart3, resource: 'financial-reports' },
  { name: 'Display Antrian', labelKey: 'nav_queue', path: '/queue', icon: Monitor },
  { name: 'Audit Logs', labelKey: 'nav_audit', path: '/audit-logs', icon: History, resource: 'financial-reports' },
  { name: 'Pengaturan', labelKey: 'nav_settings', path: '/settings', icon: Settings, resource: 'settings' },
];

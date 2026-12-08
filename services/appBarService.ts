import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';
import { Download, Printer, type IconNode } from 'lucide';
import { showToast } from './toastService';

export interface AppBarAction {
  id: string;
  icon: IconNode;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'accent';
}

export interface RouteAppBarMeta {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  actions?: AppBarAction[];
}

export interface AppBarOverride {
  pathname: string;
  title?: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: AppBarAction[];
}

const REPORT_ACTIONS: AppBarAction[] = [
  {
    id: 'print-lb1',
    icon: Printer,
    label: 'Cetak laporan',
    variant: 'accent',
    onClick: () => {
      if (!isServer) window.print();
    },
  },
  {
    id: 'download-lb1',
    icon: Download,
    label: 'Unduh laporan',
    onClick: () => showToast('Laporan LB1 siap diunduh sebagai PDF.', 'info'),
  },
];

const ROUTE_META: Record<string, RouteAppBarMeta> = {
  '/': { title: 'Dashboard', subtitle: 'Klinik Aisiyah Moyudan' },
  '/patients': { title: 'Database Pasien' },
  '/patients/add': {
    title: 'Registrasi Pasien',
    subtitle: 'Pemeriksaan Awal',
    backTo: '/patients',
    backLabel: 'Kembali ke daftar pasien',
  },
  '/triage': { title: 'Triage Perawat' },
  '/medical-records': { title: 'Rekam Medis' },
  '/pharmacy': { title: 'Farmasi' },
  '/pharmacy/add': {
    title: 'Tambah Item Obat',
    subtitle: 'Farmasi',
    backTo: '/pharmacy',
    backLabel: 'Kembali ke farmasi',
  },
  '/pharmacy/report': {
    title: 'Laporan LB1',
    subtitle: 'Farmasi',
    backTo: '/pharmacy',
    backLabel: 'Kembali ke farmasi',
    actions: REPORT_ACTIONS,
  },
  '/cashier': { title: 'Kasir & Billing' },
  '/reservations': { title: 'Reservasi' },
  '/scheduler': { title: 'Jadwal Dokter' },
  '/telemedicine': { title: 'Telemedicine' },
  '/doctors': { title: 'Tenaga Medis' },
  '/doctors/add': {
    title: 'Tambah Dokter',
    subtitle: 'Tenaga Medis',
    backTo: '/doctors',
    backLabel: 'Kembali ke daftar dokter',
  },
  '/referrals': { title: 'Rujukan RS' },
  '/bpjs': { title: 'BPJS Bridging' },
  '/insurance-claims': { title: 'Klaim Asuransi' },
  '/financial-reports': { title: 'Laporan Keuangan' },
  '/audit-logs': { title: 'Audit Logs' },
  '/settings': { title: 'Pengaturan' },
  '/queue': {
    title: 'Display Antrian',
    subtitle: 'Klinik Aisiyah Moyudan',
    backTo: '/',
    backLabel: 'Kembali ke dashboard',
  },
};

export function getRouteAppBarMeta(pathname: string): RouteAppBarMeta {
  if (pathname.startsWith('/portal/')) {
    return {
      title: 'Portal Pasien',
      backTo: '/patients',
      backLabel: 'Kembali ke daftar pasien',
    };
  }
  return ROUTE_META[pathname] ?? { title: 'Klinik Aisiyah Moyudan' };
}

const [appBarOverride, setAppBarOverrideSignal] = createSignal<AppBarOverride | null>(null);

export function setAppBarOverride(override: AppBarOverride) {
  if (isServer) return;
  setAppBarOverrideSignal(override);
}

export function clearAppBarOverride(pathname?: string) {
  if (isServer) return;
  setAppBarOverrideSignal((prev) => {
    if (!prev) return null;
    if (pathname && prev.pathname !== pathname) return prev;
    return null;
  });
}

export function useAppBarOverride() {
  return appBarOverride;
}

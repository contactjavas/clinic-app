import { createSignal } from 'solid-js';
import { isServer } from '@solidjs/web';

export type Language = 'id' | 'jv';

export const TRANSLATIONS = {
  id: {
    welcome: 'Halo, Selamat Pagi',
    patient_portal: 'Portal Pasien',
    visit_history: 'Riwayat Kunjungan',
    digital_card: 'Kartu Digital',
    blood_group: 'Gol. Darah',
    age: 'Umur',
    not_found: 'Pasien Tidak Ditemukan',
    back: 'Kembali',
    risk_score: 'Skor Risiko Kesehatan',
    reorder: 'Pesan Ulang',
    supplier_notified: 'Supplier telah dikirimi email pemesanan otomatis.',
    save: 'Simpan',
    logout: 'Keluar Sesi',
    role_session: 'Role Sesi Server',
    install_app: 'Pasang Aplikasi',
    offline_mode: 'Mode Offline — Mutasi diantrekan lokal',
    sync_now: 'Sinkronkan Data Sekarang',
    new_patient: 'Pasien Baru',
    new_patient_short: 'Pasien',
    dashboard_subtitle: 'Ringkasan aktivitas Klinik Aisiyah Moyudan hari ini.',
    settings_title: 'Pengaturan Klinik',
    settings_subtitle: 'Atur tampilan tema, bahasa antarmuka, cabang, PWA, dan sinkronisasi database.',
    reservations_title: 'Reservasi & Booking',
    reservations_subtitle: 'Kelola jadwal kunjungan tatap muka dan telemedicine pasien.',
    telemedicine_title: 'Ruang Telemedicine',
    telemedicine_subtitle: 'Konsultasi video WebRTC dengan pencatatan medis terintegrasi ke SQLite.',
    bpjs_title: 'BPJS V-Claim Bridging',
    bpjs_subtitle: 'Verifikasi kepesertaan JKN-KIS, pendaftaran antrian BPJS, dan penerbitan SEP terintegrasi.',
    cashier_title: 'Kasir & Billing',
    cashier_subtitle: 'Automasi sinkronisasi billing gabungan & bukti bayar WhatsApp.',
    nav_dashboard: 'Dashboard',
    nav_patients: 'Pasien',
    nav_triage: 'Triage Perawat',
    nav_medical_records: 'Rekam Medis',
    nav_pharmacy: 'Farmasi',
    nav_cashier: 'Kasir & Billing',
    nav_reservations: 'Reservasi',
    nav_scheduler: 'Jadwal Dokter',
    nav_telemedicine: 'Telemedicine',
    nav_doctors: 'Tenaga Medis',
    nav_referrals: 'Rujukan RS',
    nav_bpjs: 'BPJS Bridging',
    nav_claims: 'Klaim Asuransi',
    nav_financial: 'Laporan Keuangan',
    nav_queue: 'Display Antrian',
    nav_audit: 'Audit Logs',
    nav_settings: 'Pengaturan',
    mobile_home: 'Beranda',
    mobile_patients: 'Pasien',
    mobile_records: 'Rekam',
    mobile_pharmacy: 'Farmasi',
    mobile_menu: 'Menu',
  },
  jv: {
    welcome: 'Sugeng Enjang',
    patient_portal: 'Gapura Pasien',
    visit_history: 'Riwayat Mriksa',
    digital_card: 'Kertu Digital',
    blood_group: 'Gol. Darah',
    age: 'Yuswa',
    not_found: 'Pasien Mboten Pinanggih',
    back: 'Wangsul',
    risk_score: 'Skor Resiko Kasarasan',
    reorder: 'Kulakan Malih',
    supplier_notified: 'Supplier sampun dikirimi email kulakan otomatis.',
    save: 'Simpen',
    logout: 'Medal Sesi',
    role_session: 'Peran Sesi Server',
    install_app: 'Pasang Aplikasi',
    offline_mode: 'Mode Offline — Owah-owahan dipunantreaken',
    sync_now: 'Sinkronaken Data Sakmenika',
    new_patient: 'Pasien Enggal',
    new_patient_short: 'Pasien',
    dashboard_subtitle: 'Ringkesan kagiyatan Klinik Aisiyah Moyudan dinten menika.',
    settings_title: 'Pangaturan Klinik',
    settings_subtitle: 'Atur tema tampilan, basa aplikasi, cabang, PWA, lan sinkronisasi basis data.',
    reservations_title: 'Reservasi & Jadwal',
    reservations_subtitle: 'Kelola jadwal rawuh wonten klinik lan telemedicine pasien.',
    telemedicine_title: 'Ruang Telemedicine',
    telemedicine_subtitle: 'Konsultasi video WebRTC kanthi cathetan medis kasimpen dhateng SQLite.',
    bpjs_title: 'Bridging BPJS V-Claim',
    bpjs_subtitle: 'Prikso kepesertaan JKN-KIS, daftar antrian BPJS, lan terbitaken SEP.',
    cashier_title: 'Kasir & Tagihan',
    cashier_subtitle: 'Tagihan gabungan otomatis lan bukti bayar digital WhatsApp.',
    nav_dashboard: 'Beranda Utama',
    nav_patients: 'Data Pasien',
    nav_triage: 'Triage Perawat',
    nav_medical_records: 'Rekam Medis',
    nav_pharmacy: 'Farmasi Obat',
    nav_cashier: 'Kasir & Tagihan',
    nav_reservations: 'Reservasi',
    nav_scheduler: 'Jadwal Dokter',
    nav_telemedicine: 'Telemedicine',
    nav_doctors: 'Tenaga Medis',
    nav_referrals: 'Rujukan RS',
    nav_bpjs: 'BPJS Bridging',
    nav_claims: 'Klaim Asuransi',
    nav_financial: 'Laporan Arta',
    nav_queue: 'Layar Antrian',
    nav_audit: 'Cathetan Audit',
    nav_settings: 'Pangaturan',
    mobile_home: 'Beranda',
    mobile_patients: 'Pasien',
    mobile_records: 'Rekam',
    mobile_pharmacy: 'Farmasi',
    mobile_menu: 'Menu',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.id;

const [currentLang, setCurrentLangSignal] = createSignal<Language>('id');

export const initLanguageFromClient = () => {
  if (isServer) return;
  const stored = localStorage.getItem('app_lang');
  if (stored === 'jv' || stored === 'id') {
    setCurrentLangSignal(stored);
  }
};

export const useLanguage = () => currentLang;
export const getCurrentLanguage = (): Language => currentLang();

export const setLanguage = (lang: Language) => {
  if (isServer) return;
  setCurrentLangSignal(lang);
  localStorage.setItem('app_lang', lang);
};

export const getTranslation = (lang: Language, key: TranslationKey) => {
  return TRANSLATIONS[lang][key] || TRANSLATIONS.id[key];
};

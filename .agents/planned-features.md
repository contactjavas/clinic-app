# Rencana Pengembangan Fitur Selanjutnya

## Selesai (Terimplementasi)
- [x] **Server-Side Persistence (SQLite)**: Migrasi penyimpanan permanen ke `node:sqlite` dengan WAL mode via SolidJS Server Functions.
- [x] **Autentikasi Petugas, RBAC & Cookie `HttpOnly`**: `StaffAuthGate` dengan passcode hash (`scrypt`), cookie sesi bertanda tangan persisten lintas reload, dan proteksi rute/aksi per role (`ADMIN`, `DOCTOR`, `NURSE`).
- [x] **E-Signature**: Tanda tangan digital dokter pada rekam medis.
- [x] **Referral Management**: Pembuatan dan pelacakan surat rujukan RS.
- [x] **Automated Billing Sync**: Sinkronisasi status resep farmasi ke kasir dan dukungan Batch Invoicing.
- [x] **Advanced Lab Analytics & Unggah Dokumen Lab**: Grafik tren kronologis lab serta unggah/pratinjau/unduh berkas PDF/gambar lab tersimpan di server & SQLite.
- [x] **Multi-Language Support (`id` / `jv`)**: Dukungan Bahasa Indonesia dan Basa Jawa pada navigasi utama, dashboard, reservasi, kasir, telemedicine, BPJS, farmasi, portal, dan pengaturan.
- [x] **Gemini AI Klinis**: AI Insights, AI Scribe (SOAP), AI Patient Risk Score, AI ICD-10 Suggestions, dan Gemini TTS antrian.
- [x] **Nurse Triage KPI**: Dashboard metrik dan beban kerja perawat triage.
- [x] **Telemedicine WebRTC & Catatan Medis Terpersisten**: Ruang konsultasi video WebRTC dengan signaling server dan penyimpanan catatan medis langsung ke kunjungan SQLite.
- [x] **Barcode Obat (`BarcodeDetector`)**: Pemindaian barcode kamera/foto + fallback manual yang tersimpan pada tabel `medicines`.
- [x] **BPJS V-Claim & WhatsApp Server Adapters**: Adapter server berbasis environment variables (`.env.example`) dengan mode Sandbox + persistensi antrian BPJS dan SEP ke SQLite.
- [x] **Aktivasi PWA, Service Worker & Offline Sync Queue (IndexedDB)**: `public/manifest.json` + ikon di `Document.tsx`, `public/sw.js` terdaftar di `clientSetup.ts`, tombol install PWA, dan antrean mutasi offline IndexedDB dengan replay otomatis saat online.
- [x] **Laporan Keuangan & Farmasi**: Visualisasi laporan keuangan, klaim asuransi, dan laporan farmasi LB1.

## Perlu Penyelesaian / Peningkatan Teknis (Pasca-Fase 4)
- [ ] **Akses Publik Patient Portal**: Pisahkan rute `/portal/:id` (dengan token/OTP pasien) agar dapat diakses pasien secara mandiri tanpa harus melewati `StaffAuthGate`.
- [ ] **Cetak Label Thermal & Email Auto-Reorder Produksi**: Hubungkan cetak label barcode thermal dan notifikasi email supplier SMTP untuk produksi.
- [ ] **Mobile App Wrapper (TWA CI/CD)**: Tambahkan konfigurasi Bubblewrap dan pipeline CI/CD untuk build APK/AAB Android secara otomatis.

## Fitur Baru yang Direncanakan
- [ ] **AI Patient Assistant**: Chatbot Gemini untuk membantu pasien melakukan reservasi mandiri via Patient Portal.
- [ ] **Inventory AI Forecasting**: Prediksi kebutuhan stok obat menggunakan Gemini berdasarkan histori pemakaian dan tren musiman penyakit.

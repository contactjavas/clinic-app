import { For, createSignal } from 'solid-js';
import { Building2, CheckCircle2, Database, Globe, Monitor, Moon, RefreshCw, ShieldCheck, Sun } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { setThemeMode, useThemeMode, type ThemeMode } from '../services/themeService';
import { getTranslation, setLanguage, useLanguage, type Language } from '../services/i18nService';
import { syncService, usePendingSyncCount, useSyncStatus } from '../services/syncService';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';
import PwaInstallButton from '../components/common/PwaInstallButton';

export function Settings() {
  const store = useClinicStore();
  const themeMode = useThemeMode();
  const language = useLanguage();
  const pendingSyncCount = usePendingSyncCount();
  const syncStatus = useSyncStatus();
  const [syncing, setSyncing] = createSignal(false);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language(), key);

  const handleRefreshDb = async () => {
    setSyncing(true);
    try {
      const flushResult = await syncService.flushQueue();
      await store.refreshAll();
      if (flushResult.synced > 0) {
        showToast(
          `${flushResult.synced} antrean offline terkirim & seluruh data klinik tersinkronisasi.`,
          'success'
        );
      } else {
        showToast('Seluruh data klinik berhasil disinkronkan dengan SQLite.', 'success');
      }
    } catch {
      showToast('Gagal menyinkronkan data dari server.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const themeOptions: Array<{ mode: ThemeMode; label: string; desc: string; icon: typeof Sun }> = [
    { mode: 'system', label: 'Ikuti Sistem', desc: 'Otomatis sesuai preferensi perangkat', icon: Monitor },
    { mode: 'light', label: 'Mode Terang', desc: 'Tampilan bersih untuk siang hari', icon: Sun },
    { mode: 'dark', label: 'Mode Gelap', desc: 'Nyaman di mata untuk shift malam', icon: Moon },
  ];

  const langOptions: Array<{ code: Language; label: string; desc: string }> = [
    { code: 'id', label: 'Bahasa Indonesia', desc: 'Standar operasional klinik nasional' },
    { code: 'jv', label: 'Basa Jawa (Krama)', desc: 'Ramah pasien lokal Moyudan & Sleman' },
  ];

  return (
    <div data-component="Settings" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">{t('settings_title')}</h1>
          <p class="text-sm text-muted font-medium mt-1">{t('settings_subtitle')}</p>
        </div>
        <PwaInstallButton />
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-4">
          <h2 class="text-sm font-black uppercase tracking-widest text-muted">Tema Tampilan</h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <For each={themeOptions}>
              {(opt) => {
                const active = () => themeMode() === opt.mode;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setThemeMode(opt.mode);
                      showToast(`Tema diubah ke ${opt.label}.`, 'info');
                    }}
                    class={`p-4 rounded-2xl border text-left transition-all space-y-2 ${
                      active()
                        ? 'bg-emerald-500/10 border-emerald-500 text-main'
                        : 'bg-input border-main text-muted hover:text-main'
                    }`}
                  >
                    <Icon icon={opt.icon} size={20} class={active() ? 'text-emerald-600' : 'text-muted'} />
                    <p class="text-xs font-black text-main">{opt.label}</p>
                    <p class="text-[11px] font-medium text-muted leading-snug">{opt.desc}</p>
                  </button>
                );
              }}
            </For>
          </div>
        </section>

        <section class="bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-4">
          <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
            <Icon icon={Globe} size={15} class="text-emerald-600" /> Bahasa Portal &amp; Aplikasi
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <For each={langOptions}>
              {(opt) => {
                const active = () => language() === opt.code;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage(opt.code);
                      showToast(`Bahasa diubah ke ${opt.label}.`, 'info');
                    }}
                    class={`p-4 rounded-2xl border text-left transition-all space-y-1 ${
                      active()
                        ? 'bg-emerald-500/10 border-emerald-500'
                        : 'bg-input border-main hover:border-emerald-500/40'
                    }`}
                  >
                    <div class="flex items-center justify-between">
                      <p class="text-sm font-black text-main">{opt.label}</p>
                      {active() && <Icon icon={CheckCircle2} size={16} class="text-emerald-600" />}
                    </div>
                    <p class="text-xs font-medium text-muted">{opt.desc}</p>
                  </button>
                );
              }}
            </For>
          </div>
        </section>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section class="lg:col-span-7 bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-4">
          <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
            <Icon icon={Building2} size={15} class="text-emerald-600" /> Cabang Klinik Terdaftar
          </h2>
          <div class="space-y-3">
            <For each={store.branches()}>
              {(branch) => (
                <div class="p-4 rounded-2xl bg-input border border-main flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p class="text-sm font-black text-main">{branch.name}</p>
                    <p class="text-xs font-semibold text-muted">{branch.address}</p>
                  </div>
                  <div class="text-left sm:text-right">
                    <span class="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 text-[10px] font-black uppercase">
                      {branch.code}
                    </span>
                    <p class="text-xs font-bold text-muted mt-1">{branch.phone}</p>
                  </div>
                </div>
              )}
            </For>
          </div>
        </section>

        <section class="lg:col-span-5 bg-surface border border-main rounded-[2rem] p-6 shadow-soft flex flex-col justify-between gap-5">
          <div class="space-y-3">
            <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
              <Icon icon={Database} size={15} class="text-emerald-600" /> Penyimpanan &amp; Antrean Offline
            </h2>
            <div class="p-4 rounded-2xl bg-input border border-main space-y-2 text-xs font-semibold text-muted">
              <div class="flex justify-between">
                <span>Pasien Terdaftar</span>
                <span class="font-black text-main">{store.patients().length}</span>
              </div>
              <div class="flex justify-between">
                <span>Kunjungan Medis</span>
                <span class="font-black text-main">{store.visits().length}</span>
              </div>
              <div class="flex justify-between">
                <span>Stok Obat &amp; BHP</span>
                <span class="font-black text-main">{store.medicines().length}</span>
              </div>
              <div class="flex justify-between">
                <span>Reservasi</span>
                <span class="font-black text-main">{store.reservations().length}</span>
              </div>
              <div class="flex justify-between pt-2 border-t border-main">
                <span>Antrean Offline (IndexedDB)</span>
                <span class={`font-black ${pendingSyncCount() > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {pendingSyncCount()} tertunda ({syncStatus()})
                </span>
              </div>
            </div>
          </div>

          <div class="space-y-3">
            <div class="flex items-center gap-2 text-xs font-bold text-emerald-600">
              <Icon icon={ShieldCheck} size={16} /> SQLite + PWA Service Worker Aktif
            </div>
            <button
              type="button"
              onClick={handleRefreshDb}
              disabled={syncing()}
              class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Icon icon={RefreshCw} size={16} class={syncing() ? 'animate-spin' : ''} />
              {syncing() ? 'Menyinkronkan...' : t('sync_now')}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Settings;

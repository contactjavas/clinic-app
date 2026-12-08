import { For, Show } from 'solid-js';
import { X, Bell, AlertTriangle, CheckCircle2 } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import Icon from './common/Icon';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationDrawer(props: NotificationDrawerProps) {
  const store = useClinicStore();

  const lowStock = () => store.medicines().filter((m) => m.stock < (m.minStock ?? 40));

  return (
    <Show when={props.isOpen}>
      <div
        data-component="NotificationDrawer"
        class="fixed inset-0 z-[120] flex justify-end bg-slate-900/50 backdrop-blur-sm animate-fade-in"
      >
        <div class="w-full max-w-sm bg-surface h-full border-l border-main shadow-glow flex flex-col">
          <div class="p-6 border-b border-main flex items-center justify-between">
            <div class="flex items-center gap-3">
              <Icon icon={Bell} size={18} class="text-emerald-600" />
              <h3 class="font-black text-main">Notifikasi Klinik</h3>
            </div>
            <button
              type="button"
              onClick={() => props.onClose()}
              aria-label="Tutup panel notifikasi"
              class="p-2 rounded-xl bg-input text-muted hover:text-main"
            >
              <Icon icon={X} size={18} />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-5 space-y-3 scrollbar-thin">
            <For each={lowStock()}>
              {(med) => (
                <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
                  <Icon icon={AlertTriangle} size={18} class="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p class="text-xs font-black text-main">Stok Obat Menipis</p>
                    <p class="text-[11px] text-muted mt-0.5">
                      {med.name} tersisa {med.stock} {med.unit}.
                    </p>
                  </div>
                </div>
              )}
            </For>

            <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
              <Icon icon={CheckCircle2} size={18} class="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p class="text-xs font-black text-main">Basis Data SQLite Aktif</p>
                <p class="text-[11px] text-muted mt-0.5">
                  Seluruh data pasien, rekam medis, dan farmasi tersimpan secara lokal di server.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Show>
  );
}

export default NotificationDrawer;

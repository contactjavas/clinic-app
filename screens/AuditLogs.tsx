import { For, createMemo, createSignal } from 'solid-js';
import { Activity, Clock, RefreshCw, Search, Shield, User } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

export function AuditLogs() {
  const store = useClinicStore();
  const [search, setSearch] = createSignal('');
  const [resourceFilter, setResourceFilter] = createSignal('ALL');
  const [refreshing, setRefreshing] = createSignal(false);

  const resources = createMemo(() => {
    const set = new Set<string>();
    for (const log of store.auditLogs()) set.add(log.resource);
    return ['ALL', ...Array.from(set)];
  });

  const filteredLogs = createMemo(() => {
    const q = search().trim().toLowerCase();
    return store.auditLogs().filter((log) => {
      const matchRes = resourceFilter() === 'ALL' || log.resource === resourceFilter();
      const matchQ =
        !q ||
        log.userName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.resource.toLowerCase().includes(q);
      return matchRes && matchQ;
    });
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await store.refreshAuditLogs();
      showToast('Log audit terbaru dimuat dari SQLite.', 'info');
    } catch {
      showToast('Gagal memuat log audit.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div data-component="AuditLogs" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">Audit Trail Sistem</h1>
          <p class="text-sm text-muted font-medium mt-1">Rekam jejak aktivitas pengguna yang tersimpan permanen di SQLite.</p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing()}
          class="px-5 py-3 bg-surface border border-main rounded-2xl font-black text-xs uppercase tracking-widest text-main shadow-soft flex items-center justify-center gap-2 hover:border-emerald-500 disabled:opacity-60"
        >
          <Icon icon={RefreshCw} size={16} class={refreshing() ? 'animate-spin text-emerald-600' : 'text-emerald-600'} />
          Muat Ulang
        </button>
      </div>

      <div class="bg-surface border border-main rounded-[2rem] p-4 shadow-soft flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1">
          <Icon icon={Search} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
            placeholder="Cari pengguna, aksi, atau rincian aktivitas..."
            class="w-full pl-11 pr-4 py-2.5 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={resourceFilter()}
          onChange={(e) => setResourceFilter(e.currentTarget.value)}
          class="px-4 py-2.5 bg-input border border-main rounded-2xl text-xs font-black uppercase text-main"
        >
          <For each={resources()}>
            {(res) => <option value={res}>{res === 'ALL' ? 'Semua Modul' : res}</option>}
          </For>
        </select>
      </div>

      <div class="bg-surface border border-main rounded-[2rem] shadow-soft overflow-hidden">
        <div class="divide-y divide-[var(--border-main)]">
          <For
            each={filteredLogs()}
            fallback={
              <div class="p-12 text-center text-sm font-bold text-muted">Belum ada catatan log audit.</div>
            }
          >
            {(log) => (
              <div class="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-hover transition-colors">
                <div class="flex items-start gap-3.5 min-w-0">
                  <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                    <Icon icon={Shield} size={18} />
                  </div>
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 text-[10px] font-black uppercase tracking-wider">
                        {log.action}
                      </span>
                      <span class="px-2.5 py-0.5 rounded-lg bg-input border border-main text-[10px] font-bold text-muted uppercase">
                        {log.resource}
                      </span>
                    </div>
                    <p class="text-sm font-bold text-main break-words">{log.details}</p>
                    <div class="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
                      <span class="inline-flex items-center gap-1">
                        <Icon icon={User} size={12} /> {log.userName}
                      </span>
                      <span class="inline-flex items-center gap-1">
                        <Icon icon={Activity} size={12} /> ID: {log.userId}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-1.5 text-[11px] font-bold text-muted shrink-0 self-end sm:self-center">
                  <Icon icon={Clock} size={13} />
                  <span>{new Date(log.timestamp).toLocaleString('id-ID')}</span>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}

export default AuditLogs;

import { For, Show } from 'solid-js';
import { Download, ArrowDownLeft, ArrowUpRight } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import { downloadCsvFile } from '../../services/exportService';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

export function TransactionTab() {
  const store = useClinicStore();

  const formatTime = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleExportCsv = () => {
    const txs = store.pharmacyTransactions();
    if (txs.length === 0) {
      showToast('Belum ada transaksi farmasi untuk diekspor.', 'warning');
      return;
    }
    const ok = downloadCsvFile(
      `log-farmasi-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Waktu', 'Aksi', 'Tipe', 'Obat', 'Jumlah', 'Satuan', 'Kunjungan', 'Catatan'],
      txs.map((t) => [
        t.id,
        t.createdAt,
        t.action,
        t.type,
        t.medicineName,
        t.quantity,
        t.unit,
        t.visitId ?? '-',
        t.notes ?? '',
      ])
    );
    if (ok) {
      showToast(`Log transaksi (${txs.length} baris) berhasil diunduh sebagai CSV.`, 'success');
    }
  };

  return (
    <div
      data-component="TransactionTab"
      class="bg-surface rounded-[2.5rem] border border-main shadow-soft overflow-hidden animate-fade-in"
    >
      <div class="p-6 border-b border-main flex items-center justify-between gap-3">
        <div>
          <h3 class="font-black text-main">Log Transaksi Keluar/Masuk</h3>
          <p class="text-xs font-semibold text-muted">
            {store.pharmacyTransactions().length} catatan tersimpan di SQLite
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          aria-label="Unduh log transaksi CSV"
          class="inline-flex items-center gap-2 px-4 py-2.5 bg-input border border-main rounded-xl text-xs font-black text-main hover:border-emerald-500/40 hover:text-emerald-600 transition-colors"
        >
          <Icon icon={Download} size={16} /> Ekspor CSV
        </button>
      </div>
      <div class="p-4 space-y-3">
        <Show
          when={store.pharmacyTransactions().length > 0}
          fallback={
            <p class="text-center text-muted font-bold py-10">
              Belum ada mutasi stok obat tercatat.
            </p>
          }
        >
          <For each={store.pharmacyTransactions()}>
            {(log) => (
              <div class="flex items-center justify-between gap-3 p-4 sm:p-5 bg-input/50 rounded-2xl border border-main">
                <div class="flex items-center gap-3.5 min-w-0">
                  <div
                    class={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      log.type === 'IN'
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-blue-500/10 text-blue-600'
                    }`}
                  >
                    <Icon icon={log.type === 'IN' ? ArrowDownLeft : ArrowUpRight} size={20} />
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-main truncate">{log.medicineName}</p>
                    <p class="text-[10px] font-black text-muted uppercase truncate">
                      {log.action} &bull; {formatTime(log.createdAt)}
                      {log.notes ? ` · ${log.notes}` : ''}
                    </p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <p
                    class={`font-black text-sm tabular-nums ${
                      log.type === 'IN' ? 'text-emerald-600' : 'text-blue-600'
                    }`}
                  >
                    {log.type === 'IN' ? '+' : '-'}
                    {log.quantity} {log.unit}
                  </p>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}

export default TransactionTab;

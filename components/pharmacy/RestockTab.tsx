import { For, Show, createSignal } from 'solid-js';
import { AlertTriangle, Loader2, PackagePlus } from 'lucide';
import { getTranslation, type Language } from '../../services/i18nService';
import type { Medicine } from '../../types';
import Icon from '../common/Icon';

interface RestockTabProps {
  lowStockItems: Medicine[];
  onRestock: (med: Medicine, qty: number) => void;
  restockingId: string | null;
  lang: Language;
}

export function RestockTab(props: RestockTabProps) {
  const [qtyMap, setQtyMap] = createSignal<Record<string, number>>({});

  const getQty = (med: Medicine) => qtyMap()[med.id] ?? Math.max(50, (med.minStock ?? 50) * 2 - med.stock);

  return (
    <div data-component="RestockTab" class="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div class="bg-surface p-6 sm:p-8 rounded-[3rem] border border-main shadow-soft space-y-8">
        <div>
          <h3 class="text-2xl font-black text-main">Daftar Kebutuhan Reorder &amp; Restock</h3>
          <p class="text-xs font-semibold text-muted mt-1">
            Tambahkan stok langsung ke database SQLite dan catat otomatis di Log Transaksi.
          </p>
        </div>
        <div class="space-y-4">
          <Show
            when={props.lowStockItems.length > 0}
            fallback={<p class="text-center text-muted font-bold py-10">Stok semua item aman.</p>}
          >
            <For each={props.lowStockItems}>
              {(med) => (
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-input/50 rounded-2xl border border-main">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-surface rounded-xl flex items-center justify-center text-rose-500 shrink-0">
                      <Icon icon={AlertTriangle} size={20} />
                    </div>
                    <div>
                      <p class="font-bold text-main">{med.name}</p>
                      <p class="text-[10px] font-black text-muted uppercase">
                        Sisa: {med.stock} {med.unit} &bull; Batas: {med.minStock ?? 50}
                      </p>
                    </div>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      aria-label={`Jumlah restock ${med.name}`}
                      value={getQty(med)}
                      onInput={(e) =>
                        setQtyMap((prev) => ({
                          ...prev,
                          [med.id]: Math.max(1, parseInt(e.currentTarget.value, 10) || 1),
                        }))
                      }
                      class="w-20 px-3 py-2.5 bg-surface border border-main rounded-xl text-sm font-black text-main text-center tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={props.restockingId === med.id}
                      onClick={() => props.onRestock(med, getQty(med))}
                      class="px-5 py-3 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Show
                        when={props.restockingId === med.id}
                        fallback={<Icon icon={PackagePlus} size={14} />}
                      >
                        <Icon icon={Loader2} size={14} class="animate-spin" />
                      </Show>
                      {getTranslation(props.lang, 'reorder').toUpperCase()}
                    </button>
                  </div>
                </div>
              )}
            </For>
          </Show>
        </div>
      </div>
    </div>
  );
}

export default RestockTab;

import { For, Show, createMemo } from 'solid-js';
import { Layers, AlertTriangle, ClipboardList, Pill, Printer, Loader2, PackagePlus, Pencil } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import { VisitStatus, type Medicine } from '../../types';
import Icon from '../common/Icon';

interface InventoryTabProps {
  filteredMeds: Medicine[];
  lowStockItems: Medicine[];
  onEditMedicine: (med: Medicine) => void;
  onQuickRestock: (med: Medicine) => void;
  restockingId: string | null;
}

export function InventoryTab(props: InventoryTabProps) {
  const store = useClinicStore();

  const dispensedSummary = createMemo(() => {
    const outCount = store
      .pharmacyTransactions()
      .filter((tx) => tx.type === 'OUT')
      .reduce((sum, tx) => sum + tx.quantity, 0);
    const completedPrescriptions = store
      .visits()
      .filter(
        (v) =>
          (v.status === VisitStatus.BILLING || v.status === VisitStatus.DONE) &&
          (v.prescription?.length ?? 0) > 0
      ).length;
    return { outCount, completedPrescriptions };
  });

  return (
    <div data-component="InventoryTab" class="space-y-8 animate-fade-in">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
        <div class="bg-surface p-6 rounded-[2rem] border border-main shadow-soft flex items-center gap-5">
          <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <Icon icon={Layers} size={22} />
          </div>
          <div>
            <p class="text-[10px] font-black text-muted uppercase tracking-widest">Total Item</p>
            <h4 class="text-2xl font-black text-main tracking-tighter tabular-nums">
              {store.medicines().length}
            </h4>
          </div>
        </div>

        <div
          class={`p-6 rounded-[2rem] border flex items-center gap-5 ${
            props.lowStockItems.length > 0 ? 'bg-orange-500/10 border-orange-500/20' : 'bg-surface border-main'
          }`}
        >
          <div
            class={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              props.lowStockItems.length > 0 ? 'bg-orange-500 text-white' : 'bg-input text-muted'
            }`}
          >
            <Icon icon={AlertTriangle} size={22} />
          </div>
          <div>
            <p class="text-[10px] font-black text-muted uppercase tracking-widest">Stok Menipis</p>
            <h4
              class={`text-2xl font-black tracking-tighter tabular-nums ${
                props.lowStockItems.length > 0 ? 'text-orange-600' : 'text-main'
              }`}
            >
              {props.lowStockItems.length}
            </h4>
          </div>
        </div>

        <div class="bg-emerald-600 p-6 rounded-[2rem] text-white flex items-center justify-between shadow-glow">
          <div>
            <p class="text-[10px] font-black text-emerald-100 uppercase tracking-widest">Resep Terlayani</p>
            <h4 class="text-2xl font-black tracking-tighter tabular-nums">
              {dispensedSummary().completedPrescriptions} Resep
            </h4>
            <p class="text-[11px] font-semibold text-emerald-100/90 mt-0.5">
              {dispensedSummary().outCount} unit obat keluar
            </p>
          </div>
          <Icon icon={ClipboardList} size={32} class="opacity-20" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 print:hidden">
        <For each={props.filteredMeds}>
          {(med) => (
            <div class="bg-surface p-6 rounded-[2.5rem] border border-main shadow-soft hover:shadow-glow transition-all duration-300 group">
              <div class="flex items-start justify-between mb-6">
                <div
                  class={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    med.stock < (med.minStock ?? 50)
                      ? 'bg-orange-500/10 text-orange-600'
                      : 'bg-input text-muted'
                  }`}
                >
                  <Icon icon={Pill} size={28} />
                </div>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => props.onEditMedicine(med)}
                    aria-label={`Ubah atau restock ${med.name}`}
                    class="p-2 bg-input rounded-xl text-muted hover:text-emerald-600 transition-colors shadow-sm"
                  >
                    <Icon icon={Pencil} size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    aria-label={`Cetak label ${med.name}`}
                    class="p-2 bg-input rounded-xl text-muted hover:text-emerald-600 transition-colors shadow-sm"
                  >
                    <Icon icon={Printer} size={15} />
                  </button>
                </div>
              </div>

              <h3 class="font-extrabold text-main">{med.name}</h3>
              <p class="text-[10px] font-bold text-muted uppercase mt-0.5">
                {med.category || 'Umum'} &bull; Min {med.minStock ?? 20}
              </p>
              <Show when={med.barcode}>
                <p class="text-[10px] font-mono font-bold text-emerald-600 mt-1 truncate">
                  {med.barcode}
                </p>
              </Show>
              <div class="flex justify-between items-end mt-4">
                <div>
                  <p class="text-[11px] font-bold text-muted uppercase">
                    Rp {med.price.toLocaleString('id-ID')}
                  </p>
                  <div class="text-lg font-black text-main tracking-tighter mt-1 tabular-nums">
                    {med.stock} <span class="text-xs font-bold text-muted">{med.unit}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => props.onQuickRestock(med)}
                  disabled={props.restockingId === med.id}
                  class={`p-3 rounded-xl shadow-soft active:scale-95 transition-all ${
                    med.stock < (med.minStock ?? 50)
                      ? 'bg-rose-500 text-white shadow-glow'
                      : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                  }`}
                  title="Tambah stok +50"
                  aria-label={`Restock cepat ${med.name}`}
                >
                  <Show
                    when={props.restockingId === med.id}
                    fallback={<Icon icon={PackagePlus} size={16} />}
                  >
                    <Icon icon={Loader2} size={16} class="animate-spin" />
                  </Show>
                </button>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export default InventoryTab;

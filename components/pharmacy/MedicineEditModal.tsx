import { createSignal } from 'solid-js';
import { PackagePlus, Save, X } from 'lucide';
import type { Medicine } from '../../types';
import Icon from '../common/Icon';

interface MedicineEditModalProps {
  medicine: Medicine;
  onClose: () => void;
  onRestock: (medicineId: string, quantity: number, notes: string) => Promise<void>;
  onUpdate: (payload: {
    medicineId: string;
    name: string;
    category: string;
    unit: string;
    price: number;
    stock: number;
    minStock: number;
    barcode?: string;
  }) => Promise<void>;
}

export function MedicineEditModal(props: MedicineEditModalProps) {
  const [mode, setMode] = createSignal<'RESTOCK' | 'EDIT'>('RESTOCK');
  const [addQty, setAddQty] = createSignal(50);
  const [restockNotes, setRestockNotes] = createSignal('Restock inventori farmasi');

  const [name, setName] = createSignal(props.medicine.name);
  const [category, setCategory] = createSignal(props.medicine.category ?? 'Umum');
  const [unit, setUnit] = createSignal(props.medicine.unit);
  const [price, setPrice] = createSignal(props.medicine.price);
  const [stock, setStock] = createSignal(props.medicine.stock);
  const [minStock, setMinStock] = createSignal(props.medicine.minStock ?? 20);
  const [barcode, setBarcode] = createSignal(props.medicine.barcode ?? '');
  const [saving, setSaving] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (saving()) return;
    setSaving(true);
    try {
      if (mode() === 'RESTOCK') {
        await props.onRestock(props.medicine.id, addQty(), restockNotes().trim());
      } else {
        await props.onUpdate({
          medicineId: props.medicine.id,
          name: name().trim(),
          category: category().trim(),
          unit: unit().trim(),
          price: price(),
          stock: stock(),
          minStock: minStock(),
          barcode: barcode().trim(),
        });
      }
      props.onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      data-component="MedicineEditModal"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
    >
      <form
        onSubmit={handleSubmit}
        class="bg-surface border border-main rounded-[2rem] w-full max-w-md p-6 sm:p-7 shadow-glow space-y-5"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-emerald-600">
              Kelola Stok Obat
            </p>
            <h3 class="text-lg font-black text-main mt-0.5">{props.medicine.name}</h3>
            <p class="text-xs font-semibold text-muted">
              Stok saat ini: {props.medicine.stock} {props.medicine.unit}
            </p>
          </div>
          <button
            type="button"
            onClick={() => props.onClose()}
            aria-label="Tutup modal obat"
            class="p-2 rounded-xl bg-input text-muted hover:text-main"
          >
            <Icon icon={X} size={18} />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-1.5 bg-input p-1 rounded-2xl border border-main">
          <button
            type="button"
            onClick={() => setMode('RESTOCK')}
            class={`py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              mode() === 'RESTOCK' ? 'bg-surface text-emerald-600 shadow-soft' : 'text-muted'
            }`}
          >
            Tambah Stok
          </button>
          <button
            type="button"
            onClick={() => setMode('EDIT')}
            class={`py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              mode() === 'EDIT' ? 'bg-surface text-emerald-600 shadow-soft' : 'text-muted'
            }`}
          >
            Ubah Data Obat
          </button>
        </div>

        {mode() === 'RESTOCK' ? (
          <div class="space-y-4">
            <div class="space-y-1.5">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">
                Jumlah Tambahan ({props.medicine.unit})
              </label>
              <input
                type="number"
                min="1"
                max="100000"
                required
                value={addQty()}
                onInput={(e) => setAddQty(Math.max(1, parseInt(e.currentTarget.value, 10) || 1))}
                class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-black text-main"
              />
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">
                Catatan Restock
              </label>
              <input
                type="text"
                value={restockNotes()}
                onInput={(e) => setRestockNotes(e.currentTarget.value)}
                class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                placeholder="No. faktur / nama supplier..."
              />
            </div>
          </div>
        ) : (
          <div class="grid grid-cols-2 gap-3">
            <div class="col-span-2 space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Nama Obat</label>
              <input
                type="text"
                required
                value={name()}
                onInput={(e) => setName(e.currentTarget.value)}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Kategori</label>
              <input
                type="text"
                value={category()}
                onInput={(e) => setCategory(e.currentTarget.value)}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Satuan</label>
              <input
                type="text"
                required
                value={unit()}
                onInput={(e) => setUnit(e.currentTarget.value)}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Harga (Rp)</label>
              <input
                type="number"
                min="0"
                required
                value={price()}
                onInput={(e) => setPrice(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Stok Total</label>
              <input
                type="number"
                min="0"
                required
                value={stock()}
                onInput={(e) => setStock(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Batas Min. Stok</label>
              <input
                type="number"
                min="0"
                required
                value={minStock()}
                onInput={(e) => setMinStock(Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-bold text-main"
              />
            </div>
            <div class="space-y-1">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">Barcode</label>
              <input
                type="text"
                value={barcode()}
                onInput={(e) => setBarcode(e.currentTarget.value.replace(/[^a-zA-Z0-9-]/g, ''))}
                placeholder="899..."
                class="w-full px-3.5 py-2.5 bg-input border border-main rounded-xl text-sm font-mono font-bold text-main"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving()}
          class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Icon icon={mode() === 'RESTOCK' ? PackagePlus : Save} size={16} />
          {saving() ? 'Menyimpan...' : mode() === 'RESTOCK' ? `Tambah +${addQty()} ${props.medicine.unit}` : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  );
}

export default MedicineEditModal;

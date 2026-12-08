import { createSignal } from 'solid-js';
import { ArrowLeft, Pill, Save } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import BarcodeScanner from '../components/pharmacy/BarcodeScanner';
import Icon from '../components/common/Icon';

export function AddMedicine() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const [barcode, setBarcode] = createSignal('');
  const [saving, setSaving] = createSignal(false);

  const [name, setName] = createSignal('');
  const [category, setCategory] = createSignal('Antibiotik');
  const [unit, setUnit] = createSignal('Tablet');
  const [price, setPrice] = createSignal('');
  const [stock, setStock] = createSignal('');
  const [minStock, setMinStock] = createSignal('20');

  const handleSave = async () => {
    if (!name().trim() || saving()) {
      showToast('Nama obat wajib diisi.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await store.createMedicine({
        name: name().trim(),
        category: category(),
        unit: unit(),
        price: Number(price()) || 0,
        stock: Number(stock()) || 0,
        minStock: Number(minStock()) || 20,
        barcode: barcode().trim() || undefined,
      });
      await store.logAction(
        'CREATE_MEDICINE',
        'PHARMACY',
        `Menambahkan item obat ${name().trim()}${barcode().trim() ? ` (Barcode: ${barcode().trim()})` : ''}`
      );
      showToast('Item obat berhasil disimpan ke inventori!', 'success');
      navigate('/pharmacy');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan obat.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-component="AddMedicine" class="max-w-2xl mx-auto space-y-8 pb-20">
      <header class="flex items-center gap-4 lg:py-2">
        <button
          type="button"
          onClick={() => navigate('/pharmacy')}
          aria-label="Kembali ke farmasi"
          class="hidden lg:inline-flex p-3 rounded-2xl bg-surface border border-main text-main hover:bg-surface-hover transition-all shadow-soft active:scale-95"
        >
          <Icon icon={ArrowLeft} size={24} />
        </button>
        <div>
          <h1 class="hidden lg:block text-2xl font-black text-main tracking-tight">Tambah Item Obat</h1>
          <p class="text-xs sm:text-sm font-medium text-muted">
            Registrasikan item farmasi baru lengkap dengan barcode ke gudang SQLite.
          </p>
        </div>
      </header>

      <div class="bg-surface rounded-[2.5rem] border border-main shadow-soft p-6 sm:p-8 md:p-12 animate-fade-in space-y-8">
        <div class="flex flex-col items-center gap-5">
          <div class="w-20 h-20 rounded-[1.75rem] bg-emerald-500/10 text-emerald-600 flex items-center justify-center shadow-inner">
            <Icon icon={Pill} size={36} />
          </div>
          <BarcodeScanner value={barcode()} onChange={setBarcode} />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="md:col-span-2 space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Nama Obat / Alkes
            </label>
            <input
              type="text"
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main"
              placeholder="Contoh: Amoxicillin 500mg"
            />
          </div>
          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">Kategori</label>
            <select
              value={category()}
              onChange={(e) => setCategory(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main appearance-none"
            >
              <option value="Antibiotik">Antibiotik</option>
              <option value="Analgesik">Analgesik</option>
              <option value="Antihipertensi">Antihipertensi</option>
              <option value="Antidiabetes">Antidiabetes</option>
              <option value="Vitamin">Vitamin</option>
              <option value="Sirup">Sirup</option>
              <option value="Umum">Umum</option>
            </select>
          </div>
          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">Satuan</label>
            <select
              value={unit()}
              onChange={(e) => setUnit(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main appearance-none"
            >
              <option value="Tablet">Tablet</option>
              <option value="Strip">Strip</option>
              <option value="Botol">Botol</option>
              <option value="Ampul">Ampul</option>
              <option value="Tube">Tube</option>
            </select>
          </div>
          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Harga Jual (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={price()}
              onInput={(e) => setPrice(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main"
              placeholder="0"
            />
          </div>
          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">Stok Awal</label>
            <input
              type="number"
              min="0"
              value={stock()}
              onInput={(e) => setStock(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main"
              placeholder="0"
            />
          </div>
          <div class="md:col-span-2 space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Batas Minimum Stok
            </label>
            <input
              type="number"
              min="0"
              value={minStock()}
              onInput={(e) => setMinStock(e.currentTarget.value)}
              class="w-full px-5 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-bold text-main"
              placeholder="20"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving()}
          class="w-full py-5 bg-emerald-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-3 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          <Icon icon={Save} size={18} /> {saving() ? 'Menyimpan...' : 'Simpan ke Inventori'}
        </button>
      </div>
    </div>
  );
}

export default AddMedicine;

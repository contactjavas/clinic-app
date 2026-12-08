import { For, Show, Switch, Match, createMemo, createSignal } from 'solid-js';
import { Plus, Bell } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { COLORS } from '../constants';
import { VisitStatus, type Medicine } from '../types';
import { requestNotificationPermission } from '../services/notificationService';
import { useLanguage } from '../services/i18nService';
import {
  dismissPharmacyAlert,
  notifyBillingSync,
  usePharmacySyncAlert,
} from '../services/storageSyncService';
import { showToast } from '../services/toastService';
import InventoryTab from '../components/pharmacy/InventoryTab';
import OrdersTab from '../components/pharmacy/OrdersTab';
import TransactionTab from '../components/pharmacy/TransactionTab';
import RestockTab from '../components/pharmacy/RestockTab';
import MedicineEditModal from '../components/pharmacy/MedicineEditModal';
import Icon from '../components/common/Icon';

type PharmacyTab = 'STOCK' | 'ORDERS' | 'LOG' | 'PO';
const TABS: PharmacyTab[] = ['STOCK', 'ORDERS', 'LOG', 'PO'];

export function Pharmacy() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const lang = useLanguage();
  const [activeTab, setActiveTab] = createSignal<PharmacyTab>('STOCK');
  const [isProcessingOrder, setIsProcessingOrder] = createSignal<string | null>(null);
  const [restockingId, setRestockingId] = createSignal<string | null>(null);
  const [editingMed, setEditingMed] = createSignal<Medicine | null>(null);
  const newOrderAlert = usePharmacySyncAlert();

  const lowStockItems = createMemo(() =>
    store.medicines().filter((m) => m.stock < (m.minStock ?? 50))
  );

  const incomingOrders = createMemo(() =>
    store
      .visits()
      .filter((v) => v.status === VisitStatus.PHARMACY)
      .map((v) => ({
        ...v,
        patient: store.patients().find((p) => p.id === v.patientId),
      }))
  );

  const handleQuickRestock = async (med: Medicine, quantity = 50, notes = 'Restock cepat dari tab Farmasi') => {
    if (restockingId()) return;
    setRestockingId(med.id);
    try {
      const result = await store.restockMedicine({ medicineId: med.id, quantity, notes });
      await store.logAction(
        'RESTOCK_MEDICINE',
        'Pharmacy',
        `Restock ${med.name} +${quantity} ${med.unit} (stok kini ${result.medicine.stock})`
      );
      showToast(
        `Stok ${med.name} bertambah +${quantity} ${med.unit} (Total: ${result.medicine.stock}).`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah stok obat.', 'error');
    } finally {
      setRestockingId(null);
    }
  };

  const handleUpdateMedicine = async (payload: {
    medicineId: string;
    name: string;
    category: string;
    unit: string;
    price: number;
    stock: number;
    minStock: number;
    barcode?: string;
  }) => {
    try {
      const updated = await store.updateMedicine(payload);
      await store.logAction('UPDATE_MEDICINE', 'Pharmacy', `Memperbarui data obat ${updated.name}`);
      showToast(`Data obat ${updated.name} berhasil diperbarui.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui data obat.', 'error');
      throw err;
    }
  };

  const handleSelesaiRacik = async (orderId: string, patientName?: string) => {
    setIsProcessingOrder(orderId);
    try {
      await requestNotificationPermission();
      const result = await store.completePharmacyDispensing(orderId, patientName);
      await store.logAction(
        'FINISH_DISPENSING',
        'Pharmacy',
        `Dispensing selesai untuk ${patientName ?? orderId} (${result.transactions.length} item obat dipotong stok)`
      );
      notifyBillingSync(orderId);
      showToast(
        `Resep ${patientName ?? ''} selesai & ${result.transactions.length} item stok dipotong. Diteruskan ke Kasir.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses status resep.', 'error');
    } finally {
      setIsProcessingOrder(null);
    }
  };

  const tabLabel = (tab: PharmacyTab) => {
    if (tab === 'STOCK') return 'Inventori';
    if (tab === 'ORDERS') return 'Resep Masuk';
    if (tab === 'LOG') return 'Log Transaksi';
    return 'Restock';
  };

  return (
    <div data-component="Pharmacy" class="max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-10">
      <header class="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 print:hidden">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-main tracking-tight">Farmasi Terpadu</h1>
          <p class="text-sm text-muted font-medium mt-1">Stok obat, pemotongan otomatis &amp; monitoring resep real-time.</p>
        </div>
        <div class="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/pharmacy/report')}
            class="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-surface border border-main text-main font-black text-xs sm:text-sm shadow-soft hover:bg-surface-hover transition-all"
          >
            Laporan LB1
          </button>
          <button
            type="button"
            onClick={() => navigate('/pharmacy/add')}
            class="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-white font-black text-xs sm:text-sm shadow-glow transition-all hover:bg-emerald-700 active:scale-95"
            style={{ 'background-color': COLORS.primary }}
          >
            <Icon icon={Plus} size={18} /> Tambah Item
          </button>
        </div>
      </header>

      <Show when={newOrderAlert()}>
        <div class="bg-emerald-600 text-white p-4 rounded-2xl flex items-center justify-between shadow-glow animate-fade-in">
          <button
            type="button"
            onClick={() => {
              setActiveTab('ORDERS');
              dismissPharmacyAlert();
            }}
            class="flex items-center gap-3 text-left"
          >
            <Icon icon={Bell} size={18} />
            <span class="font-black text-xs sm:text-sm uppercase tracking-wider">
              Resep Baru Masuk dari Dokter! Ketuk untuk membuka.
            </span>
          </button>
          <button
            type="button"
            onClick={dismissPharmacyAlert}
            aria-label="Tutup peringatan resep"
            class="text-white/75 hover:text-white px-2"
          >
            ✕
          </button>
        </div>
      </Show>

      <div class="flex overflow-x-auto gap-2 p-1.5 bg-input rounded-[1.5rem] max-w-full w-fit border border-main print:hidden">
        <For each={TABS}>
          {(tab) => (
            <button
              type="button"
              onClick={() => setActiveTab(tab)}
              class={`px-5 sm:px-7 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap relative ${
                activeTab() === tab
                  ? 'bg-surface text-emerald-600 shadow-soft border border-main'
                  : 'text-muted hover:text-main'
              }`}
            >
              {tabLabel(tab)}
              <Show when={tab === 'ORDERS' && incomingOrders().length > 0}>
                <span class="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] border-2 border-surface font-black">
                  {incomingOrders().length}
                </span>
              </Show>
              <Show when={tab === 'PO' && lowStockItems().length > 0}>
                <span class="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 text-white rounded-full flex items-center justify-center text-[10px] border-2 border-surface font-black">
                  {lowStockItems().length}
                </span>
              </Show>
            </button>
          )}
        </For>
      </div>

      <Switch>
        <Match when={activeTab() === 'STOCK'}>
          <InventoryTab
            filteredMeds={store.medicines()}
            lowStockItems={lowStockItems()}
            onEditMedicine={(med) => setEditingMed(med)}
            onQuickRestock={(med) => void handleQuickRestock(med, 50)}
            restockingId={restockingId()}
          />
        </Match>
        <Match when={activeTab() === 'ORDERS'}>
          <OrdersTab
            incomingOrders={incomingOrders()}
            onFinishOrder={handleSelesaiRacik}
            isProcessingOrder={isProcessingOrder()}
          />
        </Match>
        <Match when={activeTab() === 'LOG'}>
          <TransactionTab />
        </Match>
        <Match when={activeTab() === 'PO'}>
          <RestockTab
            lowStockItems={lowStockItems()}
            onRestock={(med, qty) => void handleQuickRestock(med, qty, 'Restock dari daftar kebutuhan reorder')}
            restockingId={restockingId()}
            lang={lang()}
          />
        </Match>
      </Switch>

      <Show when={editingMed()} keyed>
        {(med) => (
          <MedicineEditModal
            medicine={med}
            onClose={() => setEditingMed(null)}
            onRestock={(_medicineId, qty, notes) => handleQuickRestock(med, qty, notes)}
            onUpdate={handleUpdateMedicine}
          />
        )}
      </Show>
    </div>
  );
}

export default Pharmacy;

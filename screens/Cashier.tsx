import { Show, createMemo, createSignal } from 'solid-js';
import { Wallet, Bell, Cloud, CloudOff, RefreshCw } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { clearAppBarOverride, setAppBarOverride } from '../services/appBarService';
import { VisitStatus, PaymentType } from '../types';
import { usePendingSyncCount, useSyncStatus } from '../services/syncService';
import { useBillingSyncAlert, dismissBillingAlert } from '../services/storageSyncService';
import { sendDigitalInvoice } from '../services/whatsappService';
import { getTranslation, useLanguage } from '../services/i18nService';
import { showToast } from '../services/toastService';
import BillingList from '../components/cashier/BillingList';
import BillingDetail, { type BatchBillingEntry } from '../components/cashier/BillingDetail';
import Icon from '../components/common/Icon';

export function Cashier() {
  const store = useClinicStore();
  const lang = useLanguage();
  const [searchTerm, setSearchTerm] = createSignal('');
  const [selectedVisitIds, setSelectedVisitIds] = createSignal<string[]>([]);
  const [paymentMethod, setPaymentMethod] = createSignal<'CASH' | 'TRANSFER' | 'BPJS'>('CASH');
  const [isProcessing, setIsProcessing] = createSignal(false);
  const [viewMode, setViewMode] = createSignal<'LIST' | 'DETAIL'>('LIST');
  const syncStatus = useSyncStatus();
  const pendingCount = usePendingSyncCount();
  const newBillingAlert = useBillingSyncAlert();

  const batchBillingData = createMemo<BatchBillingEntry[]>(() => {
    const visits = store.visits();
    const patients = store.patients();
    const medicines = store.medicines();
    const entries: BatchBillingEntry[] = [];

    for (const id of selectedVisitIds()) {
      const visit = visits.find((v) => v.id === id);
      if (!visit) continue;
      const patient = patients.find((p) => p.id === visit.patientId);
      const adminFee = 10000;
      const consultFee = visit.paymentType === PaymentType.BPJS ? 0 : 50000;
      const medicineItems = (visit.prescription || []).map((medId) => {
        const med = medicines.find((m) => m.id === medId);
        return {
          name: med?.name || medId,
          price: med?.price || 0,
          qty: 1,
          total: med?.price || 0,
        };
      });
      const medicineTotal = medicineItems.reduce((acc, curr) => acc + curr.total, 0);
      const subtotal = adminFee + consultFee + medicineTotal;
      const finalTotal = visit.paymentType === PaymentType.BPJS ? 0 : subtotal;
      entries.push({
        visit,
        patient,
        adminFee,
        consultFee,
        medicineItems,
        subtotal,
        finalTotal,
        isBpjs: visit.paymentType === PaymentType.BPJS,
      });
    }
    return entries;
  });

  const filteredVisits = createMemo(() => {
    const q = searchTerm().trim().toLowerCase();
    const patients = store.patients();
    return store
      .visits()
      .filter(
        (v) =>
          (v.status === VisitStatus.BILLING || v.status === VisitStatus.DONE) &&
          (!q ||
            (patients.find((p) => p.id === v.patientId)?.name ?? '').toLowerCase().includes(q) ||
            v.queueNumber.toLowerCase().includes(q))
      )
      .sort((a, b) => (a.status === VisitStatus.BILLING ? -1 : b.status === VisitStatus.BILLING ? 1 : 0));
  });

  const exitDetailMode = () => {
    setViewMode('LIST');
    clearAppBarOverride('/cashier');
  };

  const toggleSelection = (id: string) => {
    const prev = selectedVisitIds();
    const nextIds = prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id];
    setSelectedVisitIds(nextIds);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      if (nextIds.length > 0) {
        const firstVisit = store.visits().find((v) => v.id === nextIds[0]);
        const firstPatient = firstVisit
          ? store.patients().find((p) => p.id === firstVisit.patientId)
          : undefined;
        setViewMode('DETAIL');
        setAppBarOverride({
          pathname: '/cashier',
          title:
            nextIds.length === 1
              ? firstPatient?.name ?? 'Detail Billing'
              : `Batch Billing (${nextIds.length})`,
          subtitle: 'Kasir & Billing',
          backLabel: 'Kembali ke daftar antrian kasir',
          onBack: exitDetailMode,
        });
      } else {
        exitDetailMode();
      }
    }
  };

  const handleProcessPayment = async () => {
    const batch = batchBillingData();
    if (batch.length === 0 || isProcessing()) return;

    setIsProcessing(true);
    try {
      const result = await store.processBatchPayment({
        visitIds: batch.map((entry) => entry.visit.id),
        paymentMethod: paymentMethod(),
      });
      const totalBatch = result.bills.reduce((acc, b) => acc + b.total, 0);

      let waModeLabel = '';
      for (const data of batch) {
        const bill = result.bills.find((b) => b.visitId === data.visit.id);
        if (data.patient?.phone && bill) {
          const items = bill.items.map((item) => ({
            description: item.description,
            total: item.total,
          }));
          try {
            const waResult = await sendDigitalInvoice(
              data.patient.phone,
              data.patient.name,
              bill.id,
              items,
              bill.total
            );
            waModeLabel = waResult.mode === 'LIVE' ? ' (WA terkirim)' : ' (WA Sandbox tercatat)';
          } catch {
            // Payment already persisted in SQLite; do not fail checkout on WA delivery error
          }
        }
      }

      await store.logAction(
        'PAYMENT_CONFIRM',
        'Billing',
        `Faktur ${result.batchId} (${paymentMethod()}) untuk ${result.bills.length} antrian senilai Rp ${totalBatch.toLocaleString('id-ID')}`
      );

      showToast(`Pembayaran tersimpan! Faktur: ${result.batchId}${waModeLabel}`, 'success');
      setSelectedVisitIds([]);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        exitDetailMode();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses pembayaran.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div data-component="Cashier" class="max-w-[1600px] mx-auto space-y-6 pb-20 md:pb-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div class={viewMode() === 'DETAIL' ? 'hidden lg:block' : 'block'}>
          <h1 class="text-2xl md:text-3xl font-extrabold text-main tracking-tight">
            {getTranslation(lang(), 'cashier_title')}
          </h1>
          <p class="text-muted font-medium text-sm">{getTranslation(lang(), 'cashier_subtitle')}</p>
        </div>

        <div class="flex items-center gap-2 px-3.5 py-2 bg-input rounded-2xl border border-main shadow-sm">
          <Show when={syncStatus() === 'online'}>
            <Icon icon={Cloud} size={16} class="text-emerald-500" />
          </Show>
          <Show when={syncStatus() === 'offline'}>
            <Icon icon={CloudOff} size={16} class="text-rose-500" />
          </Show>
          <Show when={syncStatus() === 'syncing'}>
            <Icon icon={RefreshCw} size={16} class="text-blue-500 animate-spin" />
          </Show>
          <span class="text-[10px] font-black uppercase tracking-widest text-main">
            {syncStatus() === 'online'
              ? pendingCount() > 0
                ? `${pendingCount()} Antrean Offline`
                : 'Tersinkron'
              : syncStatus() === 'offline'
              ? `Offline (${pendingCount()})`
              : 'Sinkronisasi'}
          </span>
        </div>
      </header>

      <Show when={newBillingAlert()}>
        <div class="bg-emerald-600 text-white p-4 rounded-2xl flex items-center justify-between shadow-glow animate-fade-in">
          <div class="flex items-center gap-3">
            <Icon icon={Bell} size={18} />
            <span class="font-black text-xs sm:text-sm uppercase tracking-wider">
              Antrian Baru Masuk dari Farmasi!
            </span>
          </div>
          <button
            type="button"
            onClick={dismissBillingAlert}
            aria-label="Tutup peringatan"
            class="text-white/75 hover:text-white px-2"
          >
            ✕
          </button>
        </div>
      </Show>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-210px)] min-h-[500px]">
        <div class={`${viewMode() === 'DETAIL' ? 'hidden lg:block' : 'block'} lg:col-span-4 overflow-hidden`}>
          <BillingList
            visits={filteredVisits()}
            selectedIds={selectedVisitIds()}
            onToggle={toggleSelection}
            searchTerm={searchTerm()}
            onSearchChange={setSearchTerm}
          />
        </div>

        <div class={`${viewMode() === 'LIST' ? 'hidden lg:block' : 'block'} lg:col-span-8 overflow-hidden`}>
          <Show
            when={selectedVisitIds().length > 0}
            fallback={
              <div class="h-full min-h-[300px] bg-surface rounded-[2.5rem] border-2 border-dashed border-main flex flex-col items-center justify-center text-muted p-10 text-center">
                <Icon icon={Wallet} size={48} class="mb-4 opacity-20" />
                <h3 class="font-black text-xl text-main/40">Pilih Satu atau Lebih Antrian</h3>
                <p class="font-bold uppercase text-[10px] tracking-widest mt-2">
                  Untuk melakukan batch invoicing atau single payment.
                </p>
              </div>
            }
          >
            <BillingDetail
              batchData={batchBillingData()}
              paymentMethod={paymentMethod()}
              onMethodChange={setPaymentMethod}
              onProcess={handleProcessPayment}
              isProcessing={isProcessing()}
            />
          </Show>
        </div>
      </div>
    </div>
  );
}

export default Cashier;

import { For, Show, createMemo } from 'solid-js';
import { User, Receipt, Banknote, CreditCard, ShieldCheck, Coins, Loader2, Building, Info, Users } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import type { Patient, Visit } from '../../types';
import Icon from '../common/Icon';

export interface BillingMedicineItem {
  name: string;
  price: number;
  qty: number;
  total: number;
}

export interface BatchBillingEntry {
  visit: Visit;
  patient?: Patient;
  adminFee: number;
  consultFee: number;
  medicineItems: BillingMedicineItem[];
  subtotal: number;
  finalTotal: number;
  isBpjs: boolean;
}

interface BillingDetailProps {
  batchData: BatchBillingEntry[];
  paymentMethod: 'CASH' | 'TRANSFER' | 'BPJS';
  onMethodChange: (m: 'CASH' | 'TRANSFER' | 'BPJS') => void;
  onProcess: () => void;
  isProcessing: boolean;
}

const METHODS: Array<'CASH' | 'TRANSFER' | 'BPJS'> = ['CASH', 'TRANSFER', 'BPJS'];

export function BillingDetail(props: BillingDetailProps) {
  const store = useClinicStore();

  const summary = createMemo(() => {
    const items = props.batchData;
    const isBatch = items.length > 1;
    const first = items[0];
    const branchName =
      store.branches().find((b) => b.id === first?.visit.branchId)?.name ?? 'Cabang Utama';

    return {
      isBatch,
      first,
      branchName,
      totalAdmin: items.reduce((acc, v) => acc + v.adminFee, 0),
      totalConsult: items.reduce((acc, v) => acc + v.consultFee, 0),
      allMedicines: items.flatMap((v) => v.medicineItems),
      aggregateSubtotal: items.reduce((acc, v) => acc + v.subtotal, 0),
      aggregateFinalTotal: items.reduce((acc, v) => acc + v.finalTotal, 0),
      isBpjsBatch: items.length > 0 && items.every((v) => v.isBpjs),
    };
  });

  return (
    <Show when={props.batchData.length > 0}>
      <div
        data-component="BillingDetail"
        class="bg-surface rounded-[2.5rem] border border-main shadow-soft flex flex-col h-full overflow-hidden animate-fade-in"
      >
        <div class="p-6 md:p-8 border-b border-main flex flex-col md:flex-row md:items-center justify-between gap-6 bg-input/20">
          <div class="flex items-center gap-5">
            <div
              class={`w-16 h-16 rounded-[1.5rem] bg-surface border border-main flex items-center justify-center shadow-soft ${
                summary().isBatch ? 'text-blue-600' : 'text-emerald-600'
              }`}
            >
              <Icon icon={summary().isBatch ? Users : User} size={32} />
            </div>
            <div>
              <h2 class="text-xl sm:text-2xl font-black text-main leading-tight">
                {summary().isBatch
                  ? `Billing Kolektif (${props.batchData.length} Kunjungan)`
                  : summary().first?.patient?.name}
              </h2>
              <div class="flex items-center gap-2 mt-1">
                <Icon icon={Building} size={12} class="text-muted" />
                <p class="text-xs font-bold text-muted uppercase tracking-widest">{summary().branchName}</p>
              </div>
            </div>
          </div>
          <div class="text-left md:text-right">
            <p class="text-[10px] text-muted font-black uppercase tracking-widest mb-1">Status Penagihan</p>
            <span
              class={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                summary().isBatch ? 'bg-blue-500/10 text-blue-600' : 'bg-emerald-500/10 text-emerald-600'
              }`}
            >
              {summary().isBatch ? 'BATCH INVOICE' : 'SINGLE INVOICE'}
            </span>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-6 md:p-10 space-y-10 scrollbar-thin">
          <Show when={summary().isBatch}>
            <section class="bg-blue-500/5 p-5 rounded-2xl border border-blue-500/20 flex gap-3">
              <Icon icon={Info} size={20} class="text-blue-600 shrink-0" />
              <p class="text-[11px] font-medium text-main leading-relaxed">
                Anda sedang memproses penagihan gabungan untuk beberapa antrian sekaligus. Pastikan data pasien dan resep sudah sesuai sebelum konfirmasi pelunasan.
              </p>
            </section>
          </Show>

          <section class="space-y-4">
            <h3 class="font-black text-[10px] uppercase tracking-widest text-muted flex items-center gap-2">
              <Icon icon={Receipt} size={16} /> Itemized Aggregation
            </h3>
            <div class="bg-input/30 rounded-[2rem] border border-main overflow-hidden shadow-soft">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-main text-muted text-[10px] font-black uppercase tracking-widest bg-surface-hover/30">
                    <th class="px-6 py-5 text-left">Deskripsi Layanan &amp; Obat</th>
                    <th class="px-6 py-5 text-center">Qty</th>
                    <th class="px-6 py-5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-main font-bold text-main">
                  <tr>
                    <td class="px-6 py-5">
                      Registrasi {summary().isBatch ? `(x${props.batchData.length})` : ''}
                    </td>
                    <td class="px-6 py-5 text-center">{props.batchData.length}</td>
                    <td class="px-6 py-5 text-right">Rp {summary().totalAdmin.toLocaleString('id-ID')}</td>
                  </tr>
                  <Show when={summary().totalConsult > 0}>
                    <tr>
                      <td class="px-6 py-5">
                        Konsultasi Dokter {summary().isBatch ? '(Gabungan)' : ''}
                      </td>
                      <td class="px-6 py-5 text-center">{summary().isBatch ? '-' : '1'}</td>
                      <td class="px-6 py-5 text-right">
                        Rp {summary().totalConsult.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  </Show>
                  <For each={summary().allMedicines}>
                    {(item) => (
                      <tr>
                        <td class="px-6 py-5">{item.name}</td>
                        <td class="px-6 py-5 text-center">{item.qty}</td>
                        <td class="px-6 py-5 text-right">Rp {item.total.toLocaleString('id-ID')}</td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </section>

          <div class="flex flex-col items-end gap-3 pt-6 border-t border-main">
            <Show when={summary().isBpjsBatch}>
              <div class="flex justify-between w-full md:w-80 text-sm font-black text-emerald-600 px-4 bg-emerald-500/10 py-3 rounded-xl border border-emerald-500/20">
                <span>Tanggungan JKN-BPJS</span>
                <span>- Rp {summary().aggregateSubtotal.toLocaleString('id-ID')}</span>
              </div>
            </Show>
            <div class="flex justify-between w-full md:w-80 text-3xl sm:text-4xl font-black text-main pt-4 px-2 tracking-tighter">
              <span>Total Bayar</span>
              <span class="text-emerald-600">
                Rp {summary().aggregateFinalTotal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <section class="space-y-4">
            <h3 class="font-black text-[10px] uppercase tracking-widest text-muted">
              Metode Pelunasan Terpadu
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <For each={METHODS}>
                {(method) => (
                  <button
                    type="button"
                    onClick={() => props.onMethodChange(method)}
                    class={`p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 ${
                      props.paymentMethod === method
                        ? 'border-emerald-600 bg-emerald-500/10 text-emerald-600 shadow-soft'
                        : 'border-main bg-input/30 text-muted opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div class="w-12 h-12 rounded-2xl bg-surface border border-main flex items-center justify-center">
                      <Icon
                        icon={method === 'CASH' ? Banknote : method === 'TRANSFER' ? CreditCard : ShieldCheck}
                        size={24}
                      />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest">{method}</span>
                  </button>
                )}
              </For>
            </div>
          </section>
        </div>

        <div class="p-6 sm:p-8 bg-input/20 border-t border-main flex flex-col md:flex-row gap-4">
          <button
            type="button"
            onClick={() => window.print()}
            class="flex-1 py-5 bg-surface border border-main text-main rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-surface-hover transition-all"
          >
            Cetak Faktur
          </button>
          <button
            type="button"
            onClick={() => props.onProcess()}
            disabled={props.isProcessing}
            class="flex-1 py-5 bg-emerald-600 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest shadow-glow hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Show
              when={props.isProcessing}
              fallback={
                <>
                  <Icon icon={Coins} size={18} /> Konfirmasi Lunas
                </>
              }
            >
              <Icon icon={Loader2} size={20} class="animate-spin" />
            </Show>
          </button>
        </div>
      </div>
    </Show>
  );
}

export default BillingDetail;

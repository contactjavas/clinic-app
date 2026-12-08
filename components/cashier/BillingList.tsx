import { For, Show } from 'solid-js';
import { Search, ChevronRight, CheckSquare, Square } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import { PaymentType, VisitStatus, type Visit } from '../../types';
import Icon from '../common/Icon';

interface BillingListProps {
  visits: Visit[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
}

export function BillingList(props: BillingListProps) {
  const store = useClinicStore();

  const findPatientName = (patientId: string) =>
    store.patients().find((p) => p.id === patientId)?.name ?? 'Pasien';

  return (
    <div data-component="BillingList" class="flex flex-col gap-4 overflow-hidden h-full">
      <div class="bg-surface p-4 rounded-[1.5rem] border border-main shadow-soft flex items-center gap-3">
        <Icon icon={Search} size={20} class="text-muted" />
        <input
          type="text"
          placeholder="Cari nama atau no. antrian..."
          class="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none text-sm font-semibold text-main placeholder:text-muted"
          value={props.searchTerm}
          onInput={(e) => props.onSearchChange(e.currentTarget.value)}
        />
      </div>

      <div class="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
        <div class="flex items-center justify-between px-3 mb-2">
          <h3 class="text-[10px] font-black text-muted uppercase tracking-[0.2em]">
            Antrian Billing Terintegrasi
          </h3>
          <Show when={props.selectedIds.length > 0}>
            <span class="bg-emerald-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full animate-pulse">
              {props.selectedIds.length} TERPILIH
            </span>
          </Show>
        </div>

        <For each={props.visits}>
          {(visit) => {
            const isSelected = () => props.selectedIds.includes(visit.id);
            const bill = () => store.bills().find((b) => b.visitId === visit.id);
            return (
              <button
                type="button"
                onClick={() => props.onToggle(visit.id)}
                class={`w-full text-left p-6 rounded-[2rem] border transition-all duration-300 relative group ${
                  isSelected()
                    ? 'bg-emerald-600 border-emerald-600 shadow-glow text-white'
                    : 'bg-surface border-main hover:border-emerald-500/50 text-main'
                }`}
              >
                <div class="flex justify-between items-center mb-3">
                  <div class="flex items-center gap-3">
                    <Icon
                      icon={isSelected() ? CheckSquare : Square}
                      size={18}
                      class={isSelected() ? 'text-white' : 'text-muted group-hover:text-emerald-500'}
                    />
                    <span class="text-2xl font-black tracking-tighter">{visit.queueNumber}</span>
                  </div>
                  <span
                    class={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider ${
                      isSelected()
                        ? 'bg-white/20 text-white'
                        : visit.paymentType === PaymentType.BPJS
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-blue-500/10 text-blue-600'
                    }`}
                  >
                    {visit.paymentType}
                  </span>
                </div>
                <p class="font-extrabold text-base truncate">{findPatientName(visit.patientId)}</p>

                <div
                  class={`mt-4 pt-4 border-t flex items-center justify-between text-[10px] font-bold uppercase tracking-widest ${
                    isSelected() ? 'border-white/10 text-emerald-100' : 'border-main text-muted'
                  }`}
                >
                  <span class="truncate">
                    {visit.status === VisitStatus.BILLING
                      ? 'MENUNGGU BAYAR'
                      : bill()
                      ? `LUNAS · ${bill()!.id}`
                      : 'LUNAS'}
                  </span>
                  <Icon icon={ChevronRight} size={14} class={isSelected() ? 'text-white' : 'text-muted/30'} />
                </div>
              </button>
            );
          }}
        </For>
      </div>
    </div>
  );
}

export default BillingList;

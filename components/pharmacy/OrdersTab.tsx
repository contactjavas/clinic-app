import { For, Show } from 'solid-js';
import { Check, Loader2 } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import type { Patient, Visit } from '../../types';
import Icon from '../common/Icon';

export interface PharmacyOrder extends Visit {
  patient?: Patient;
}

interface OrdersTabProps {
  incomingOrders: PharmacyOrder[];
  onFinishOrder: (orderId: string, patientName?: string) => void;
  isProcessingOrder: string | null;
}

export function OrdersTab(props: OrdersTabProps) {
  const store = useClinicStore();

  const resolveMedName = (medIdOrName: string) =>
    store.medicines().find((m) => m.id === medIdOrName)?.name || medIdOrName;

  return (
    <div data-component="OrdersTab" class="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <h3 class="text-xl font-black text-main px-2">Resep Pending Farmasi</h3>
      <div class="space-y-4">
        <Show
          when={props.incomingOrders.length > 0}
          fallback={
            <div class="bg-surface p-12 rounded-[2.5rem] border-2 border-dashed border-main text-center text-muted">
              <Icon icon={Check} size={48} class="mx-auto mb-4 opacity-20" />
              <p class="font-bold">Semua resep telah selesai diracik.</p>
            </div>
          }
        >
          <For each={props.incomingOrders}>
            {(order) => (
              <div class="bg-surface p-6 sm:p-8 rounded-[2.5rem] border border-main shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div class="flex items-center gap-5 sm:gap-6">
                  <div class="w-16 h-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-black text-xl shadow-glow shrink-0">
                    {order.queueNumber}
                  </div>
                  <div>
                    <h4 class="text-xl font-black text-main leading-tight">{order.patient?.name}</h4>
                    <p class="text-xs font-bold text-muted uppercase mt-1">
                      Diagnosis: {order.diagnosis || 'Pemeriksaan Rutin'}
                    </p>
                    <div class="mt-3 flex flex-wrap gap-2">
                      <For each={order.prescription ?? []}>
                        {(p) => (
                          <span class="px-2 py-0.5 bg-input rounded text-[9px] font-bold text-main border border-main">
                            {resolveMedName(p)}
                          </span>
                        )}
                      </For>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => props.onFinishOrder(order.id, order.patient?.name)}
                  disabled={props.isProcessingOrder === order.id}
                  class="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 hover:bg-emerald-700 active:scale-95"
                >
                  <Show
                    when={props.isProcessingOrder === order.id}
                    fallback={
                      <>
                        <Icon icon={Check} size={18} /> Selesai Racik
                      </>
                    }
                  >
                    <Icon icon={Loader2} size={18} class="animate-spin" />
                  </Show>
                </button>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}

export default OrdersTab;

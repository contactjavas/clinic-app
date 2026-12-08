import { For, Show, createMemo } from 'solid-js';
import { ArrowRight, ChevronRight } from 'lucide';
import { Link, useNavigate } from '../../services/router';
import { useClinicStore } from '../../services/clinicStore';
import Icon from '../common/Icon';

export function RecentQueue() {
  const store = useClinicStore();
  const navigate = useNavigate();

  const recentVisits = createMemo(() => store.visits().slice(0, 4));
  const findPatientName = (patientId: string) =>
    store.patients().find((p) => p.id === patientId)?.name ?? 'Pasien';

  return (
    <div
      data-component="RecentQueue"
      class="bg-surface p-4 sm:p-6 rounded-2xl md:rounded-3xl border border-main shadow-soft flex flex-col h-full"
    >
      <div class="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div class="min-w-0">
          <h3 class="text-base sm:text-lg font-extrabold text-main tracking-tight truncate">
            Antrian Terkini
          </h3>
        </div>
        <Link
          to="/queue"
          class="text-emerald-600 text-xs font-bold hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[36px]"
        >
          <span>Display</span>
          <Icon icon={ArrowRight} size={14} />
        </Link>
      </div>

      <Show
        when={recentVisits().length > 0}
        fallback={
          <div class="flex-1 flex flex-col items-center justify-center py-6 text-center">
            <p class="text-sm font-semibold text-main">Belum ada antrian hari ini</p>
            <p class="text-xs text-muted mt-1">Pendaftaran pasien baru akan muncul di sini.</p>
          </div>
        }
      >
        <div class="divide-y divide-main flex-1">
          <For each={recentVisits()}>
            {(visit) => (
              <button
                type="button"
                onClick={() => navigate('/queue')}
                class="w-full flex items-center gap-3 py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-surface-hover transition-colors text-left min-h-[52px] group"
              >
                <div class="w-10 h-10 rounded-xl bg-input flex items-center justify-center font-extrabold text-main text-xs tabular-nums shrink-0 group-hover:text-emerald-600 transition-colors">
                  {visit.queueNumber}
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-bold text-main truncate">
                    {findPatientName(visit.patientId)}
                  </p>
                  <p class="text-xs text-muted truncate">{visit.status}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span
                    class={`text-xs font-bold whitespace-nowrap ${
                      visit.paymentType === 'BPJS' ? 'text-emerald-600' : 'text-blue-600'
                    }`}
                  >
                    {visit.paymentType}
                  </span>
                  <Icon
                    icon={ChevronRight}
                    size={14}
                    class="text-muted group-hover:text-main transition-colors"
                  />
                </div>
              </button>
            )}
          </For>
        </div>
      </Show>

      <button
        type="button"
        onClick={() => navigate('/queue')}
        class="w-full mt-3 sm:mt-4 py-2.5 min-h-[44px] rounded-xl border border-main text-muted text-xs sm:text-sm font-bold hover:border-emerald-500 hover:text-emerald-600 transition-colors whitespace-nowrap"
      >
        Lihat Semua Antrian
      </button>
    </div>
  );
}

export default RecentQueue;

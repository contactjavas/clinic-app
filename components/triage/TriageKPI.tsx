import { For, createMemo } from 'solid-js';
import { Clock, Activity, CheckCircle2, TrendingUp } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import { TriagePriority, VisitStatus } from '../../types';
import Icon from '../common/Icon';

export function TriageKPI() {
  const store = useClinicStore();

  const kpis = createMemo(() => {
    const visits = store.visits();
    const total = visits.length;
    const waiting = visits.filter((v) => v.status === VisitStatus.WAITING).length;
    const completed = visits.filter(
      (v) =>
        v.status === VisitStatus.CONSULTING ||
        v.status === VisitStatus.PHARMACY ||
        v.status === VisitStatus.BILLING ||
        v.status === VisitStatus.DONE
    ).length;
    const redCount = visits.filter((v) => v.triagePriority === TriagePriority.RED).length;
    const urgentCount = visits.filter((v) => v.triagePriority === TriagePriority.YELLOW).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      {
        label: 'Selesai Triage',
        value: String(completed),
        sub: `dari ${total}`,
        icon: CheckCircle2,
        color: 'text-emerald-500',
        bg: 'bg-emerald-500/10',
      },
      {
        label: 'Menunggu Triage',
        value: String(waiting),
        sub: 'Antrian aktif',
        icon: Clock,
        color: 'text-blue-500',
        bg: 'bg-blue-500/10',
      },
      {
        label: 'Prioritas Merah',
        value: String(redCount),
        sub: `${urgentCount} Urgent`,
        icon: Activity,
        color: 'text-rose-500',
        bg: 'bg-rose-500/10',
      },
      {
        label: 'Cakupan Triage',
        value: `${rate}%`,
        sub: 'Data SQLite',
        icon: TrendingUp,
        color: 'text-amber-500',
        bg: 'bg-amber-500/10',
      },
    ];
  });

  return (
    <div data-component="TriageKPI" class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 md:mb-8">
      <For each={kpis()}>
        {(kpi) => (
          <div class="bg-surface p-5 sm:p-6 rounded-[2rem] border border-main shadow-soft group hover:border-emerald-500/30 transition-all">
            <div class="flex items-center gap-3 sm:gap-4">
              <div
                class={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl ${kpi.bg} ${kpi.color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}
              >
                <Icon icon={kpi.icon} size={20} />
              </div>
              <div class="min-w-0">
                <p class="text-[9px] font-black text-muted uppercase tracking-[0.2em] truncate">{kpi.label}</p>
                <div class="flex items-baseline gap-2">
                  <h4 class="text-xl sm:text-2xl font-black text-main tracking-tighter tabular-nums">
                    {kpi.value}
                  </h4>
                  <span class="text-[8px] font-bold text-muted uppercase truncate">{kpi.sub}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

export default TriageKPI;

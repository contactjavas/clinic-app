import { For, createMemo } from 'solid-js';
import { Users, Activity, Pill, Calendar } from 'lucide';
import { Link } from '../../services/router';
import { useClinicStore } from '../../services/clinicStore';
import { VisitStatus } from '../../types';
import Icon from '../common/Icon';

interface StatCardItem {
  label: string;
  value: number;
  icon: typeof Users;
  iconBg: string;
  trend: string;
  trendTone: string;
  to: string;
}

export function StatsGrid() {
  const store = useClinicStore();

  const stats = createMemo<StatCardItem[]>(() => {
    const lowStock = store.medicines().filter((m) => m.stock <= (m.minStock ?? 20)).length;
    const activeQueue = store.visits().filter(
      (v) => v.status !== VisitStatus.DONE && v.status !== VisitStatus.CANCELLED
    ).length;

    return [
      {
        label: 'Total Pasien',
        value: store.patients().length,
        icon: Users,
        iconBg: 'bg-blue-500/12 text-blue-600',
        trend: '+12% bulan ini',
        trendTone: 'text-emerald-600',
        to: '/patients',
      },
      {
        label: 'Kunjungan',
        value: store.visits().length,
        icon: Activity,
        iconBg: 'bg-emerald-500/12 text-emerald-600',
        trend: '+5 sejak pagi',
        trendTone: 'text-emerald-600',
        to: '/queue',
      },
      {
        label: 'Stok Tipis',
        value: lowStock,
        icon: Pill,
        iconBg: lowStock > 0 ? 'bg-rose-500/12 text-rose-600' : 'bg-emerald-500/12 text-emerald-600',
        trend: lowStock > 0 ? 'Segera restock' : 'Semua aman',
        trendTone: lowStock > 0 ? 'text-rose-600' : 'text-emerald-600',
        to: '/pharmacy',
      },
      {
        label: 'Antrian Aktif',
        value: activeQueue,
        icon: Calendar,
        iconBg: 'bg-amber-500/12 text-amber-600',
        trend: activeQueue > 0 ? 'Poli Umum ramai' : 'Tidak ada antrian',
        trendTone: 'text-muted',
        to: '/queue',
      },
    ];
  });

  return (
    <div
      data-component="StatsGrid"
      class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5"
    >
      <For each={stats()}>
        {(stat) => (
          <Link
            to={stat.to}
            class="group bg-surface p-3.5 sm:p-5 rounded-2xl md:rounded-3xl border border-main shadow-soft hover:border-emerald-500/50 active:scale-[0.98] transition-all flex flex-col justify-between min-h-[104px] sm:min-h-[124px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs sm:text-[13px] font-semibold text-muted truncate">
                {stat.label}
              </span>
              <span
                class={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${stat.iconBg}`}
              >
                <Icon icon={stat.icon} size={16} />
              </span>
            </div>

            <div class="mt-2 sm:mt-3">
              <p class="text-2xl sm:text-3xl font-extrabold text-main tracking-tight tabular-nums leading-none">
                {stat.value}
              </p>
              <p class={`text-[11px] sm:text-xs font-medium mt-1.5 truncate ${stat.trendTone}`}>
                {stat.trend}
              </p>
            </div>
          </Link>
        )}
      </For>
    </div>
  );
}

export default StatsGrid;

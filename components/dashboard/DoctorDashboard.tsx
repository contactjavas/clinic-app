import { For, createMemo } from 'solid-js';
import { Users, Clock, Heart, ArrowUpRight, CheckCircle2, ChevronRight } from 'lucide';
import { Link, useNavigate } from '../../services/router';
import { useClinicStore } from '../../services/clinicStore';
import { VisitStatus } from '../../types';
import Icon from '../common/Icon';

const BAR_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

export function DoctorDashboard() {
  const navigate = useNavigate();
  const store = useClinicStore();

  const clinicalStats = createMemo(() => {
    const visits = store.visits();
    const total = visits.length;
    const activeQueue = visits.filter(
      (v) =>
        v.status === VisitStatus.WAITING ||
        v.status === VisitStatus.TRIAGE ||
        v.status === VisitStatus.CONSULTING
    ).length;
    const completed = visits.filter(
      (v) =>
        v.status === VisitStatus.PHARMACY ||
        v.status === VisitStatus.BILLING ||
        v.status === VisitStatus.DONE
    ).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const prescriptions = visits.filter((v) => (v.prescription?.length ?? 0) > 0).length;

    return [
      {
        label: 'Total Kunjungan',
        value: String(total),
        icon: Users,
        iconBg: 'bg-emerald-500/12 text-emerald-600',
        trend: `${store.patients().length} pasien terdaftar`,
        trendTone: 'text-emerald-600',
      },
      {
        label: 'Antrian Aktif',
        value: String(activeQueue),
        icon: Clock,
        iconBg: 'bg-blue-500/12 text-blue-600',
        trend: 'Menunggu / periksa',
        trendTone: 'text-muted',
      },
      {
        label: 'Selesai Diperiksa',
        value: `${completionRate}%`,
        icon: Heart,
        iconBg: 'bg-rose-500/12 text-rose-600',
        trend: `${completed} dari ${total} kunjungan`,
        trendTone: 'text-emerald-600',
      },
      {
        label: 'Resep Terbit',
        value: String(prescriptions),
        icon: CheckCircle2,
        iconBg: 'bg-amber-500/12 text-amber-600',
        trend: `${store.pharmacyTransactions().length} log farmasi`,
        trendTone: 'text-muted',
      },
    ];
  });

  const diagnosisData = createMemo(() => {
    const counts = new Map<string, number>();
    for (const v of store.visits()) {
      const raw = (v.diagnosis || '').trim();
      if (!raw) continue;
      const shortName = raw.replace(/\s*\([^)]*\)\s*/g, '').trim() || raw;
      counts.set(shortName, (counts.get(shortName) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count], idx) => ({
        name,
        count,
        color: BAR_COLORS[idx % BAR_COLORS.length],
      }));
  });

  const maxCount = createMemo(() =>
    Math.max(...diagnosisData().map((d) => d.count), 1)
  );

  const recentVisits = createMemo(() => {
    const patientMap = new Map(store.patients().map((p) => [p.id, p.name]));
    return store.visits().slice(0, 4).map((v) => ({
      id: v.id,
      queue: v.queueNumber,
      name: patientMap.get(v.patientId) ?? 'Pasien',
      status: v.status,
      diagnosis: v.diagnosis || v.symptoms || 'Menunggu pemeriksaan',
    }));
  });

  return (
    <div
      data-component="DoctorDashboard"
      class="max-w-[1400px] mx-auto space-y-4 sm:space-y-6 animate-fade-in pb-8"
    >
      <header class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-main tracking-tight truncate">
            Ringkasan Klinis
          </h1>
          <p class="text-xs sm:text-sm text-muted font-medium mt-0.5 truncate">
            Antrian pemeriksaan dan sebaran diagnosa langsung dari SQLite.
          </p>
        </div>
        <Link
          to="/medical-records"
          class="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2.5 min-h-[44px] rounded-xl sm:rounded-2xl bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-glow hover:bg-emerald-700 transition-all active:scale-95 whitespace-nowrap shrink-0"
        >
          <span>Rekam Medis</span>
          <Icon icon={ArrowUpRight} size={15} />
        </Link>
      </header>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
        <For each={clinicalStats()}>
          {(stat) => (
            <div class="bg-surface p-3.5 sm:p-5 rounded-2xl md:rounded-3xl border border-main shadow-soft flex flex-col justify-between min-h-[104px] sm:min-h-[124px]">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs sm:text-[13px] font-semibold text-muted truncate">
                  {stat.label}
                </span>
                <span
                  class={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}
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
            </div>
          )}
        </For>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div class="order-1 lg:order-2 bg-surface p-4 sm:p-6 rounded-2xl md:rounded-3xl border border-main shadow-soft flex flex-col">
          <div class="flex items-center justify-between gap-2 mb-3 sm:mb-4">
            <h3 class="text-base sm:text-lg font-extrabold text-main tracking-tight">
              Kunjungan Terakhir
            </h3>
            <Link
              to="/medical-records"
              class="text-xs font-bold text-emerald-600 hover:underline whitespace-nowrap shrink-0 min-h-[36px] inline-flex items-center"
            >
              Lihat Semua
            </Link>
          </div>
          <div class="divide-y divide-main flex-1">
            <For
              each={recentVisits()}
              fallback={<p class="text-xs font-semibold text-muted py-6 text-center">Belum ada kunjungan.</p>}
            >
              {(v) => (
                <button
                  type="button"
                  onClick={() => navigate('/medical-records')}
                  class="w-full flex items-center justify-between gap-3 py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-surface-hover transition-colors text-left min-h-[52px] group"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-11 h-10 rounded-xl bg-input flex items-center justify-center font-bold text-xs text-main tabular-nums shrink-0">
                      {v.queue}
                    </div>
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-main truncate">{v.name}</p>
                      <p class="text-xs text-muted truncate">{v.diagnosis}</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span
                      class={`text-xs font-bold whitespace-nowrap ${
                        v.status === VisitStatus.DONE ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {v.status}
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
        </div>

        <div class="order-2 lg:order-1 bg-surface p-4 sm:p-6 rounded-2xl md:rounded-3xl border border-main shadow-soft">
          <h3 class="text-base sm:text-lg font-extrabold text-main tracking-tight mb-3 sm:mb-5">
            Sebaran Diagnosa Terbanyak
          </h3>
          <div class="h-[175px] sm:h-[220px] flex items-end justify-around gap-3 pt-4">
            <For
              each={diagnosisData()}
              fallback={<p class="text-xs font-semibold text-muted self-center">Belum ada diagnosa tercatat.</p>}
            >
              {(entry) => (
                <div class="flex flex-col items-center gap-1.5 flex-1 h-full justify-end min-w-0">
                  <span class="text-xs font-extrabold text-main tabular-nums">{entry.count}</span>
                  <div class="w-full max-w-[44px] h-[115px] sm:h-[155px] flex items-end">
                    <div
                      class="w-full rounded-t-xl transition-all duration-500"
                      style={{
                        height: `${Math.max(12, Math.round((entry.count / maxCount()) * 100))}%`,
                        'background-color': entry.color,
                      }}
                    />
                  </div>
                  <span class="text-[11px] font-semibold text-muted truncate max-w-full text-center">
                    {entry.name}
                  </span>
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DoctorDashboard;
